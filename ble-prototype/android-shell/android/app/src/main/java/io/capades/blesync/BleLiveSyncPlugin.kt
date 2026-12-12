package io.capades.blesync

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.ParcelUuid
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.atomic.AtomicBoolean

/**
 * FlexCapades BLE Live Sync — Stage 1 Android-First Capacitor Native Plugin (D022).
 *
 * Thin native transport & Keystore wrapper only:
 * - Hosts the dedicated 128-bit Live Sync GATT Service (fc510001..fc510005), strictly
 *   separate from the legacy GibberWear watch service (0000FFF0).
 * - Advertises ONLY the 128-bit Service UUID + rotating 8-byte bleToken (no device name,
 *   no static user identifiers).
 * - Uses GATT Indications (PROPERTY_INDICATE + confirm=true) for Host -> Peer chunks and
 *   Write with Response (PROPERTY_WRITE) for Peer -> Host chunks.
 * - Supports 1..5 simultaneous peers in a ConcurrentHashMap keyed by BLE peer address,
 *   plus Central role scanning/connecting for Android-to-Android dual-role sessions.
 * - Provides Android Keystore hardware-backed P-256 identity key lifecycle so cryptographic
 *   deletion of identity keys is genuine on native teardown/reset (YoBiche Tightening #6).
 *
 * All Veil filtering, E2EE session crypto, SAS confirmation, ECDH-PSI, and Careful Confer
 * logic remains in the shared FlexCapades JS core.
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
@CapacitorPlugin(name = "BleLiveSync")
class BleLiveSyncPlugin : Plugin() {

    companion object {
        val UUID_SERVICE: UUID = UUID.fromString("fc510001-7e3a-4b9c-a1d0-000000000001")
        val UUID_CTRL_RX: UUID = UUID.fromString("fc510002-7e3a-4b9c-a1d0-000000000001")
        val UUID_CTRL_TX: UUID = UUID.fromString("fc510003-7e3a-4b9c-a1d0-000000000001")
        val UUID_DATA_RX: UUID = UUID.fromString("fc510004-7e3a-4b9c-a1d0-000000000001")
        val UUID_DATA_TX: UUID = UUID.fromString("fc510005-7e3a-4b9c-a1d0-000000000001")
        val UUID_CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
        const val REQUESTED_MTU = 517
        const val KEYSTORE_PROVIDER = "AndroidKeyStore"
    }

    private data class QueuedIndication(
        val device: BluetoothDevice,
        val characteristic: BluetoothGattCharacteristic,
        val payload: ByteArray
    )

    private var bluetoothManager: BluetoothManager? = null
    private var bluetoothAdapter: BluetoothAdapter? = null
    private var gattServer: BluetoothGattServer? = null
    private var advertiser: BluetoothLeAdvertiser? = null
    private var ctrlTxChar: BluetoothGattCharacteristic? = null
    private var dataTxChar: BluetoothGattCharacteristic? = null

    private val connectedPeers = ConcurrentHashMap<String, BluetoothDevice>()
    private val peerMtu = ConcurrentHashMap<String, Int>()
    private val indicationQueue = ConcurrentLinkedQueue<QueuedIndication>()
    private val indicationInFlight = AtomicBoolean(false)

    // Central role state (for Android device joining another Android Host)
    private var centralGatt: BluetoothGatt? = null
    private var activeScanCallback: ScanCallback? = null

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
            val data = JSObject().put("advertising", true)
            notifyListeners("advertiseState", data)
        }

        override fun onStartFailure(errorCode: Int) {
            val data = JSObject()
                .put("advertising", false)
                .put("errorCode", errorCode)
            notifyListeners("advertiseState", data)
        }
    }

    override fun load() {
        super.load()
        bluetoothManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        bluetoothAdapter = bluetoothManager?.adapter
        BleLiveSyncForegroundService.onStopRequested = {
            stopHostInternal()
            notifyListeners("sessionEndedFromNotification", JSObject())
        }
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun startHostServer(call: PluginCall) {
        val tokenB64 = call.getString("bleToken")
        if (tokenB64.isNullOrBlank()) {
            call.reject("Missing bleToken")
            return
        }
        val tokenBytes = Base64.decode(tokenB64, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        val manager = bluetoothManager
        val adapter = bluetoothAdapter
        if (manager == null || adapter == null || !adapter.isEnabled) {
            call.reject("BLE_UNAVAILABLE")
            return
        }
        if (!adapter.isMultipleAdvertisementSupported) {
            call.reject("BLE_PERIPHERAL_UNSUPPORTED")
            return
        }

        stopHostInternal()
        BleLiveSyncForegroundService.start(context, 0)

        val server = manager.openGattServer(context, gattServerCallback)
        if (server == null) {
            BleLiveSyncForegroundService.stop(context)
            call.reject("OPEN_GATT_SERVER_FAILED")
            return
        }
        gattServer = server

        val service = BluetoothGattService(UUID_SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY)

        val ctrlRx = BluetoothGattCharacteristic(
            UUID_CTRL_RX,
            BluetoothGattCharacteristic.PROPERTY_WRITE,
            BluetoothGattCharacteristic.PERMISSION_WRITE
        )
        val ctrlTx = BluetoothGattCharacteristic(
            UUID_CTRL_TX,
            BluetoothGattCharacteristic.PROPERTY_INDICATE,
            BluetoothGattCharacteristic.PERMISSION_READ
        ).apply {
            addDescriptor(
                BluetoothGattDescriptor(
                    UUID_CCCD,
                    BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE
                )
            )
        }
        val dataRx = BluetoothGattCharacteristic(
            UUID_DATA_RX,
            BluetoothGattCharacteristic.PROPERTY_WRITE,
            BluetoothGattCharacteristic.PERMISSION_WRITE
        )
        val dataTx = BluetoothGattCharacteristic(
            UUID_DATA_TX,
            BluetoothGattCharacteristic.PROPERTY_INDICATE,
            BluetoothGattCharacteristic.PERMISSION_READ
        ).apply {
            addDescriptor(
                BluetoothGattDescriptor(
                    UUID_CCCD,
                    BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE
                )
            )
        }

        ctrlTxChar = ctrlTx
        dataTxChar = dataTx

        service.addCharacteristic(ctrlRx)
        service.addCharacteristic(ctrlTx)
        service.addCharacteristic(dataRx)
        service.addCharacteristic(dataTx)
        server.addService(service)

        startAdvertisingToken(tokenBytes)

        val res = JSObject()
            .put("started", true)
            .put("serviceUuid", UUID_SERVICE.toString())
        call.resolve(res)
    }

    /**
     * Rotates the advertised 8-byte bleToken (YoBiche Tightening #5) without dropping
     * active remaining peers on the GATT server.
     */
    @SuppressLint("MissingPermission")
    @PluginMethod
    fun rotateAdvertisedToken(call: PluginCall) {
        val tokenB64 = call.getString("bleToken") ?: return call.reject("Missing bleToken")
        val tokenBytes = Base64.decode(tokenB64, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        advertiser?.stopAdvertising(advertiseCallback)
        startAdvertisingToken(tokenBytes)
        call.resolve(JSObject().put("rotated", true))
    }

    @SuppressLint("MissingPermission")
    private fun startAdvertisingToken(tokenBytes: ByteArray) {
        val adv = bluetoothAdapter?.bluetoothLeAdvertiser ?: return
        advertiser = adv
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setConnectable(true)
            .setTimeout(0)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .build()
        // Privacy guardrail: NEVER include device name or static user identifiers in advertisement.
        val data = AdvertiseData.Builder()
            .setIncludeDeviceName(false)
            .setIncludeTxPowerLevel(false)
            .addServiceUuid(ParcelUuid(UUID_SERVICE))
            .addServiceData(ParcelUuid(UUID_SERVICE), tokenBytes)
            .build()
        adv.startAdvertising(settings, data, advertiseCallback)
    }

    /**
     * Queues a GATT Indication (confirm = true) to a connected peer.
     */
    @SuppressLint("MissingPermission")
    @PluginMethod
    fun sendIndication(call: PluginCall) {
        val peerAddress = call.getString("peerId") ?: return call.reject("Missing peerId")
        val charUuidStr = call.getString("characteristicUuid") ?: UUID_DATA_TX.toString()
        val chunkB64 = call.getString("chunkBase64") ?: return call.reject("Missing chunkBase64")

        val device = connectedPeers[peerAddress] ?: return call.reject("PEER_NOT_CONNECTED")
        val characteristic = when (UUID.fromString(charUuidStr)) {
            UUID_CTRL_TX -> ctrlTxChar
            else -> dataTxChar
        } ?: return call.reject("CHARACTERISTIC_NOT_READY")

        val payload = Base64.decode(chunkB64, Base64.NO_WRAP)
        indicationQueue.add(QueuedIndication(device, characteristic, payload))
        drainIndicationQueue()
        call.resolve(JSObject().put("queued", true))
    }

    @SuppressLint("MissingPermission")
    private fun drainIndicationQueue() {
        val server = gattServer ?: return
        if (!indicationInFlight.compareAndSet(false, true)) return
        val next = indicationQueue.poll()
        if (next == null) {
            indicationInFlight.set(false)
            return
        }
        val sentOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            // confirm = true enforces GATT Indication with ATT Handle Value Confirmation
            val status = server.notifyCharacteristicChanged(
                next.device,
                next.characteristic,
                true,
                next.payload
            )
            status == BluetoothStatusCodesCompat.SUCCESS
        } else {
            @Suppress("DEPRECATION")
            next.characteristic.value = next.payload
            @Suppress("DEPRECATION")
            server.notifyCharacteristicChanged(next.device, next.characteristic, true)
        }
        if (!sentOk) {
            indicationInFlight.set(false)
        }
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun disconnectPeer(call: PluginCall) {
        val peerAddress = call.getString("peerId") ?: return call.reject("Missing peerId")
        val device = connectedPeers.remove(peerAddress)
        peerMtu.remove(peerAddress)
        if (device != null) {
            gattServer?.cancelConnection(device)
        }
        BleLiveSyncForegroundService.start(context, connectedPeers.size)
        call.resolve(JSObject().put("disconnected", true))
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun connectAsCentral(call: PluginCall) {
        val tokenB64 = call.getString("bleToken") ?: return call.reject("Missing bleToken")
        val tokenBytes = Base64.decode(tokenB64, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        val scanner = bluetoothAdapter?.bluetoothLeScanner
        if (scanner == null) {
            call.reject("BLE_SCANNER_UNAVAILABLE")
            return
        }

        val filter = ScanFilter.Builder()
            .setServiceUuid(ParcelUuid(UUID_SERVICE))
            .setServiceData(ParcelUuid(UUID_SERVICE), tokenBytes)
            .build()
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build()

        val cb = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) {
                scanner.stopScan(this)
                activeScanCallback = null
                val device = result.device
                centralGatt = device.connectGatt(context, false, centralGattCallback, BluetoothDevice.TRANSPORT_LE)
                call.resolve(JSObject().put("connecting", true).put("hostAddress", device.address))
            }

            override fun onScanFailed(errorCode: Int) {
                activeScanCallback = null
                call.reject("SCAN_FAILED_$errorCode")
            }
        }
        activeScanCallback = cb
        scanner.startScan(listOf(filter), settings, cb)
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun stopAll(call: PluginCall) {
        stopHostInternal()
        stopCentralInternal()
        call.resolve(JSObject().put("stopped", true))
    }

    /**
     * Android Keystore hardware-backed P-256 identity key lifecycle (Tightening #6).
     */
    @PluginMethod
    fun ensureHardwareIdentityKey(call: PluginCall) {
        val alias = call.getString("alias") ?: "flexcapades_live_sync_id"
        val ks = KeyStore.getInstance(KEYSTORE_PROVIDER).apply { load(null) }
        if (!ks.containsAlias(alias)) {
            val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, KEYSTORE_PROVIDER)
            val spec = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_SIGN)
                .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
                .setDigests(KeyProperties.DIGEST_SHA256)
                .build()
            kpg.initialize(spec)
            kpg.generateKeyPair()
        }
        val cert = ks.getCertificate(alias)
        val spkiB64 = Base64.encodeToString(cert.publicKey.encoded, Base64.NO_WRAP)
        call.resolve(JSObject().put("alias", alias).put("spkiBase64", spkiB64))
    }

    @PluginMethod
    fun signWithIdentityKey(call: PluginCall) {
        val alias = call.getString("alias") ?: "flexcapades_live_sync_id"
        val payloadB64 = call.getString("payloadBase64") ?: return call.reject("Missing payloadBase64")
        val ks = KeyStore.getInstance(KEYSTORE_PROVIDER).apply { load(null) }
        val entry = ks.getEntry(alias, null) as? KeyStore.PrivateKeyEntry
            ?: return call.reject("IDENTITY_KEY_NOT_FOUND")
        val sig = Signature.getInstance("SHA256withECDSA").apply {
            initSign(entry.privateKey)
            update(Base64.decode(payloadB64, Base64.NO_WRAP))
        }.sign()
        call.resolve(JSObject().put("signatureBase64", Base64.encodeToString(sig, Base64.NO_WRAP)))
    }

    @PluginMethod
    fun deleteIdentityKey(call: PluginCall) {
        val alias = call.getString("alias") ?: "flexcapades_live_sync_id"
        val ks = KeyStore.getInstance(KEYSTORE_PROVIDER).apply { load(null) }
        if (ks.containsAlias(alias)) {
            ks.deleteEntry(alias)
        }
        call.resolve(JSObject().put("deleted", true))
    }

    @PluginMethod
    fun getDiagnostics(call: PluginCall) {
        val adapter = bluetoothAdapter
        val res = JSObject()
            .put("bleSupported", adapter != null)
            .put("bleEnabled", adapter?.isEnabled == true)
            .put("peripheralSupported", adapter?.isMultipleAdvertisementSupported == true)
            .put("connectedPeerCount", connectedPeers.size)
            .put("sdkInt", Build.VERSION.SDK_INT)
            .put("rpaNote", "Android uses Resolvable Private Addresses (RPA) for BLE advertising; verify with external BLE scanner during Stage 2 two-phone smoke test.")
        call.resolve(res)
    }

    private val gattServerCallback = object : BluetoothGattServerCallback() {
        @SuppressLint("MissingPermission")
        override fun onConnectionStateChange(device: BluetoothDevice, status: Int, newState: Int) {
            val peerId = device.address
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                connectedPeers[peerId] = device
                peerMtu.putIfAbsent(peerId, 23)
                BleLiveSyncForegroundService.start(context, connectedPeers.size)
                notifyListeners("peerConnected", JSObject().put("peerId", peerId))
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                connectedPeers.remove(peerId)
                peerMtu.remove(peerId)
                BleLiveSyncForegroundService.start(context, connectedPeers.size)
                notifyListeners("peerDisconnected", JSObject().put("peerId", peerId))
            }
        }

        override fun onMtuChanged(device: BluetoothDevice, mtu: Int) {
            peerMtu[device.address] = mtu
            notifyListeners("mtuChanged", JSObject().put("peerId", device.address).put("mtu", mtu))
        }

        @SuppressLint("MissingPermission")
        override fun onCharacteristicWriteRequest(
            device: BluetoothDevice,
            requestId: Int,
            characteristic: BluetoothGattCharacteristic,
            preparedWrite: Boolean,
            responseNeeded: Boolean,
            offset: Int,
            value: ByteArray?
        ) {
            if (responseNeeded) {
                gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
            }
            if (value != null && (characteristic.uuid == UUID_CTRL_RX || characteristic.uuid == UUID_DATA_RX)) {
                val ev = JSObject()
                    .put("peerId", device.address)
                    .put("characteristicUuid", characteristic.uuid.toString())
                    .put("chunkBase64", Base64.encodeToString(value, Base64.NO_WRAP))
                notifyListeners("chunkReceived", ev)
            }
        }

        @SuppressLint("MissingPermission")
        override fun onDescriptorWriteRequest(
            device: BluetoothDevice,
            requestId: Int,
            descriptor: BluetoothGattDescriptor,
            preparedWrite: Boolean,
            responseNeeded: Boolean,
            offset: Int,
            value: ByteArray?
        ) {
            if (responseNeeded) {
                gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
            }
        }

        override fun onNotificationSent(device: BluetoothDevice, status: Int) {
            indicationInFlight.set(false)
            drainIndicationQueue()
        }
    }

    private val centralGattCallback = object : BluetoothGattCallback() {
        @SuppressLint("MissingPermission")
        override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                gatt.requestMtu(REQUESTED_MTU)
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                notifyListeners("hostDisconnected", JSObject())
            }
        }

        @SuppressLint("MissingPermission")
        override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
            notifyListeners("centralMtuChanged", JSObject().put("mtu", mtu))
            gatt.discoverServices()
        }

        @SuppressLint("MissingPermission")
        override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
            val service = gatt.getService(UUID_SERVICE) ?: return
            listOf(UUID_CTRL_TX, UUID_DATA_TX).forEach { uuid ->
                val ch = service.getCharacteristic(uuid) ?: return@forEach
                gatt.setCharacteristicNotification(ch, true)
                val cccd = ch.getDescriptor(UUID_CCCD)
                if (cccd != null) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        gatt.writeDescriptor(cccd, BluetoothGattDescriptor.ENABLE_INDICATION_VALUE)
                    } else {
                        @Suppress("DEPRECATION")
                        cccd.value = BluetoothGattDescriptor.ENABLE_INDICATION_VALUE
                        @Suppress("DEPRECATION")
                        gatt.writeDescriptor(cccd)
                    }
                }
            }
            notifyListeners("centralReady", JSObject())
        }

        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            val ev = JSObject()
                .put("peerId", "host")
                .put("characteristicUuid", characteristic.uuid.toString())
                .put("chunkBase64", Base64.encodeToString(value, Base64.NO_WRAP))
            notifyListeners("chunkReceived", ev)
        }
    }

    @SuppressLint("MissingPermission")
    private fun stopHostInternal() {
        try {
            advertiser?.stopAdvertising(advertiseCallback)
        } catch (_: Throwable) {
        }
        indicationQueue.clear()
        indicationInFlight.set(false)
        connectedPeers.values.forEach { device ->
            try {
                gattServer?.cancelConnection(device)
            } catch (_: Throwable) {
            }
        }
        connectedPeers.clear()
        peerMtu.clear()
        try {
            gattServer?.close()
        } catch (_: Throwable) {
        }
        gattServer = null
        BleLiveSyncForegroundService.stop(context)
    }

    @SuppressLint("MissingPermission")
    private fun stopCentralInternal() {
        activeScanCallback?.let { cb ->
            try {
                bluetoothAdapter?.bluetoothLeScanner?.stopScan(cb)
            } catch (_: Throwable) {
            }
        }
        activeScanCallback = null
        try {
            centralGatt?.close()
        } catch (_: Throwable) {
        }
        centralGatt = null
    }

    private object BluetoothStatusCodesCompat {
        const val SUCCESS = 0
    }
}

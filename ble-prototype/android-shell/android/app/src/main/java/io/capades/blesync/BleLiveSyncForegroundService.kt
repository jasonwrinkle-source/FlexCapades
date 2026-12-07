package io.capades.blesync

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * Keeps the Android Host BLE GATT Peripheral active while an in-room Live Sync
 * session is open. Holds zero profile or rating data — lifecycle notification only.
 *
 * PROTOTYPE ONLY (D022).
 */
class BleLiveSyncForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "flexcapades_ble_live_sync"
        const val NOTIFICATION_ID = 5101
        const val ACTION_START = "io.capades.blesync.ACTION_START_LIVE_SYNC"
        const val ACTION_STOP = "io.capades.blesync.ACTION_STOP_LIVE_SYNC"
        const val EXTRA_PEER_COUNT = "peerCount"

        @Volatile
        var onStopRequested: (() -> Unit)? = null

        fun start(context: Context, peerCount: Int = 0) {
            val intent = Intent(context, BleLiveSyncForegroundService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_PEER_COUNT, peerCount)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            val intent = Intent(context, BleLiveSyncForegroundService::class.java).apply {
                action = ACTION_STOP
            }
            context.startService(intent)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            onStopRequested?.invoke()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        val peerCount = intent?.getIntExtra(EXTRA_PEER_COUNT, 0) ?: 0
        ensureChannel()
        val notification = buildNotification(peerCount)
        val serviceType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, serviceType)
        return START_NOT_STICKY
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java) ?: return
            val existing = manager.getNotificationChannel(CHANNEL_ID)
            if (existing == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "BLE Live Sync Session",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "Active while hosting a local Bluetooth Live Sync room."
                    setShowBadge(false)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    private fun buildNotification(peerCount: Int): Notification {
        val stopIntent = Intent(this, BleLiveSyncForegroundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this,
            0,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val statusText = when (peerCount) {
            0 -> "Waiting for peers to join via QR + match code"
            1 -> "1 peer connected locally over Bluetooth"
            else -> "$peerCount peers connected locally over Bluetooth"
        }

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("FlexCapades Live Sync Active")
            .setContentText(statusText)
            .setSmallIcon(android.R.drawable.stat_sys_data_bluetooth)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "End Session", stopPending)
            .build()
    }
}

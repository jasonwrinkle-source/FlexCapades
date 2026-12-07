/**
 * FlexCapades BLE Live Sync — Stock Chrome (Android) Web Bluetooth Peer Adapter
 * & Static QR Fallback Bridge
 *
 * Allows zero-install Android Chrome browsers to join an Android Capacitor Host
 * Peripheral advertising the 128-bit Live Sync Service UUID (`fc510001-...`),
 * while preserving static Sync Card QR import on browsers without Web Bluetooth
 * (e.g., iOS Safari).
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./protocol-constants.js"));
  } else {
    root.FlexCapadesWebBleClient = factory(root.FlexCapadesBleConstants);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C) {
  "use strict";

  function isWebBluetoothAvailable(nav = typeof navigator !== "undefined" ? navigator : null) {
    return Boolean(nav && nav.bluetooth && typeof nav.bluetooth.requestDevice === "function");
  }

  /**
   * Multi-device Web Bluetooth Central link manager (Stage 0 / Stage 1 shared pattern).
   * Replaces singleton `ble = {}` with an explicit `Map<deviceId, LinkRecord>`.
   */
  class WebBleLiveSyncClient {
    constructor({ navigatorObj = typeof navigator !== "undefined" ? navigator : null, onChunk = () => {}, onDisconnect = () => {} } = {}) {
      this._nav = navigatorObj;
      this._onChunk = onChunk;
      this._onDisconnect = onDisconnect;
      this.links = new Map();
    }

    canUseBle() {
      return isWebBluetoothAvailable(this._nav);
    }

    fallbackStatus() {
      if (this.canUseBle()) {
        return { mode: "ble-ready", message: "Web Bluetooth available — ready to join Android Host over BLE." };
      }
      return { mode: "static-qr-fallback", message: C.DISCLOSURES.STATIC_QR_FALLBACK };
    }

    async connectToHost({ expectedBleToken = null } = {}) {
      if (!this.canUseBle()) {
        return { ok: false, fallback: "static-qr", reason: C.DISCLOSURES.STATIC_QR_FALLBACK };
      }
      const device = await this._nav.bluetooth.requestDevice({
        filters: [{ services: [C.BLE_UUIDS.SERVICE] }]
      });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(C.BLE_UUIDS.SERVICE);
      const ctrlRx = await service.getCharacteristic(C.BLE_UUIDS.CTRL_RX);
      const ctrlTx = await service.getCharacteristic(C.BLE_UUIDS.CTRL_TX);
      const dataRx = await service.getCharacteristic(C.BLE_UUIDS.DATA_RX);
      const dataTx = await service.getCharacteristic(C.BLE_UUIDS.DATA_TX);

      const handleValue = (channel) => (ev) => {
        const dv = ev && ev.target ? ev.target.value : null;
        if (!dv) return;
        const chunk = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
        this._onChunk(device.id, channel, chunk);
      };

      const onCtrl = handleValue("ctrl");
      const onData = handleValue("data");
      await ctrlTx.startNotifications();
      ctrlTx.addEventListener("characteristicvaluechanged", onCtrl);
      await dataTx.startNotifications();
      dataTx.addEventListener("characteristicvaluechanged", onData);

      const onDisc = () => {
        this.links.delete(device.id);
        this._onDisconnect(device.id);
      };
      device.addEventListener("gattserverdisconnected", onDisc);

      const rec = {
        deviceId: device.id,
        device,
        ctrlRx,
        ctrlTx,
        dataRx,
        dataTx,
        expectedBleToken,
        onCtrl,
        onData,
        onDisc
      };
      this.links.set(device.id, rec);
      return { ok: true, deviceId: device.id };
    }

    async sendChunk(deviceId, channel, chunkUint8Array) {
      const rec = this.links.get(deviceId);
      if (!rec) throw new Error(`No active BLE link for ${deviceId}`);
      const char = channel === "ctrl" ? rec.ctrlRx : rec.dataRx;
      if (typeof char.writeValueWithResponse === "function") {
        await char.writeValueWithResponse(chunkUint8Array);
      } else {
        await char.writeValue(chunkUint8Array);
      }
    }

    disconnect(deviceId) {
      const rec = this.links.get(deviceId);
      if (!rec) return;
      try { rec.ctrlTx.removeEventListener("characteristicvaluechanged", rec.onCtrl); } catch (_) {}
      try { rec.dataTx.removeEventListener("characteristicvaluechanged", rec.onData); } catch (_) {}
      try { rec.device.removeEventListener("gattserverdisconnected", rec.onDisc); } catch (_) {}
      try { if (rec.device.gatt && rec.device.gatt.connected) rec.device.gatt.disconnect(); } catch (_) {}
      this.links.delete(deviceId);
    }

    disconnectAll() {
      for (const id of Array.from(this.links.keys())) this.disconnect(id);
    }
  }

  return Object.freeze({
    isWebBluetoothAvailable,
    WebBleLiveSyncClient
  });
});

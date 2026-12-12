/**
 * FlexCapades BLE Live Sync — 2-Party Directional ECDH-PSI (Careful Confer Option A)
 *
 * Implements D022 Careful Confer Option A + YoBiche's Reveal & BLE privacy refinements:
 *  1. Normative Two-Namespace Directional Token Encoding (`I2R` / `R2I` determined by
 *     lexicographic sort of ephemeral session pubkeys `pubA < pubB`) — guarantees Dom+Dom
 *     has ZERO intersection in Sexcapades Bow-tie (`cross`) while Dom+Sub matches cleanly.
 *  2. Exact-token-set commitment (SHA-256 over canonical sorted token set + commitment nonce)
 *     bound before exchange so a peer cannot commit one profile and transmit probing tokens.
 *  3. 32-bucket cardinality padding (random dummy tokens up to next multiple of 32) so
 *     neither peer nor relaying host can infer exact rated/Veiled topic counts.
 *  4. Pure-JS BigInt NIST P-256 group arithmetic + deterministic hash-to-curve (try-and-increment
 *     with SHA-256) so it runs identically in Node >= 20, Chrome Android, and Capacitor WebViews
 *     with zero external dependencies.
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./protocol-constants.js"),
      require("./crypto-handshake.js")
    );
  } else {
    root.FlexCapadesBlePsi = factory(
      root.FlexCapadesBleConstants,
      root.FlexCapadesBleCrypto
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C, Crypto) {
  "use strict";

  // NIST P-256 curve parameters: y^2 = x^3 - 3x + b (mod p)
  const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
  const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
  const B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
  const SQRT_EXP = (P + 1n) >> 2n; // p ≡ 3 (mod 4), so sqrt(z) = z^((p+1)/4) mod p

  function mod(a, m = P) {
    const r = a % m;
    return r >= 0n ? r : r + m;
  }

  function modPow(base, exp, m = P) {
    let result = 1n;
    let b = mod(base, m);
    let e = exp;
    while (e > 0n) {
      if ((e & 1n) === 1n) result = (result * b) % m;
      b = (b * b) % m;
      e >>= 1n;
    }
    return result;
  }

  function modInv(a, m = P) {
    return modPow(a, m - 2n, m);
  }

  function bytesToBigInt(u8) {
    let v = 0n;
    for (let i = 0; i < u8.length; i++) v = (v << 8n) | BigInt(u8[i]);
    return v;
  }

  function bigIntToBytes32(v) {
    const out = new Uint8Array(32);
    let x = v;
    for (let i = 31; i >= 0; i--) {
      out[i] = Number(x & 0xffn);
      x >>= 8n;
    }
    return out;
  }

  // Jacobian point representation: [X, Y, Z] with infinity as [0n, 1n, 0n]
  const INF = [0n, 1n, 0n];

  function pointDouble(pt) {
    const [X1, Y1, Z1] = pt;
    if (Z1 === 0n || Y1 === 0n) return INF;
    const S = mod(4n * X1 * Y1 * Y1);
    const Z1sq = mod(Z1 * Z1);
    const M = mod(3n * mod(X1 - Z1sq) * mod(X1 + Z1sq)); // a = -3 optimization
    const X3 = mod(M * M - 2n * S);
    const Y1_4 = mod(Y1 * Y1 * Y1 * Y1);
    const Y3 = mod(M * (S - X3) - 8n * Y1_4);
    const Z3 = mod(2n * Y1 * Z1);
    return [X3, Y3, Z3];
  }

  function pointAdd(p1, p2) {
    const [X1, Y1, Z1] = p1;
    const [X2, Y2, Z2] = p2;
    if (Z1 === 0n) return p2;
    if (Z2 === 0n) return p1;
    const Z1sq = mod(Z1 * Z1);
    const Z2sq = mod(Z2 * Z2);
    const U1 = mod(X1 * Z2sq);
    const U2 = mod(X2 * Z1sq);
    const S1 = mod(Y1 * Z2sq * Z2);
    const S2 = mod(Y2 * Z1sq * Z1);
    if (U1 === U2) {
      if (S1 !== S2) return INF;
      return pointDouble(p1);
    }
    const H = mod(U2 - U1);
    const R = mod(S2 - S1);
    const H2 = mod(H * H);
    const H3 = mod(H2 * H);
    const U1H2 = mod(U1 * H2);
    const X3 = mod(R * R - H3 - 2n * U1H2);
    const Y3 = mod(R * (U1H2 - X3) - S1 * H3);
    const Z3 = mod(H * Z1 * Z2);
    return [X3, Y3, Z3];
  }

  function toAffine(pt) {
    const [X, Y, Z] = pt;
    if (Z === 0n) throw new Error("Point at infinity");
    const zInv = modInv(Z);
    const zInv2 = mod(zInv * zInv);
    const zInv3 = mod(zInv2 * zInv);
    return [mod(X * zInv2), mod(Y * zInv3)];
  }

  function scalarMul(affinePt, scalar) {
    let k = mod(scalar, N);
    if (k === 0n) throw new Error("Zero scalar forbidden");
    let res = INF;
    let addend = [affinePt[0], affinePt[1], 1n];
    while (k > 0n) {
      if ((k & 1n) === 1n) res = pointAdd(res, addend);
      addend = pointDouble(addend);
      k >>= 1n;
    }
    return toAffine(res);
  }

  function encodeCompressedPoint([x, y]) {
    const out = new Uint8Array(33);
    out[0] = (y & 1n) === 1n ? 0x03 : 0x02;
    out.set(bigIntToBytes32(x), 1);
    return out;
  }

  function decodeCompressedPoint(u8) {
    if (!(u8 instanceof Uint8Array) || u8.length !== 33 || (u8[0] !== 0x02 && u8[0] !== 0x03)) {
      throw new Error("Invalid compressed P-256 point");
    }
    const x = bytesToBigInt(u8.subarray(1, 33));
    if (x >= P) throw new Error("x coordinate out of field");
    const rhs = mod(mod(x * x) * x - 3n * x + B);
    let y = modPow(rhs, SQRT_EXP);
    if (mod(y * y) !== rhs) throw new Error("Point not on P-256 curve");
    const isOdd = (y & 1n) === 1n;
    const wantOdd = u8[0] === 0x03;
    if (isOdd !== wantOdd) y = P - y;
    return [x, y];
  }

  // Deterministic try-and-increment hash-to-curve onto P-256
  async function hashTokenToCurve(tokenString) {
    for (let ctr = 0; ctr < 256; ctr++) {
      const digest = await Crypto.sha256(`flexcapades-psi-p256-v1|${ctr}|${tokenString}`);
      const x = bytesToBigInt(digest);
      if (x >= P) continue;
      const rhs = mod(mod(x * x) * x - 3n * x + B);
      const y = modPow(rhs, SQRT_EXP);
      if (mod(y * y) === rhs) {
        return [x, y];
      }
    }
    throw new Error("Hash-to-curve exhausted counter");
  }

  function randomScalar() {
    while (true) {
      const k = bytesToBigInt(Crypto.randomBytes(32));
      if (k >= 1n && k < N) return k;
    }
  }

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const rnd = Crypto.randomBytes(4);
      const j = (((rnd[0] << 24) | (rnd[1] << 16) | (rnd[2] << 8) | rnd[3]) >>> 0) % (i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /**
   * Normative Two-Namespace Directional Token Builder (YoBiche Reveal Privacy Refinement #2).
   *
   * Assigns Initiator (`I`) vs Responder (`R`) deterministically via lexicographic comparison
   * of the two ephemeral session public keys (`myEphPub < peerEphPub`).
   *
   * All ratings entering this builder MUST already be Veil-cleared!
   */
  function buildOperationTokens({
    veilClearedRatings,
    annotations = {},
    op,
    isStance = false,
    myEphPubB64,
    peerEphPubB64,
    minusOptIn = false,
    threshold = 36
  }) {
    if (!myEphPubB64 || !peerEphPubB64 || myEphPubB64 === peerEphPubB64) {
      throw new Error("Distinct ephemeral public keys required for deterministic I/R role assignment");
    }
    const isInitiator = myEphPubB64 < peerEphPubB64;
    const tokens = new Set();

    const addSexCross = (tid, r) => {
      const g = Number(r.give);
      const rec = Number(r.receive);
      if (isInitiator) {
        if (Number.isFinite(g) && g >= threshold) tokens.add(`I2R|${tid}`);
        if (Number.isFinite(rec) && rec >= threshold) tokens.add(`R2I|${tid}`);
      } else {
        // Responder swaps namespaces so I.give matches R.receive (`I2R`) and R.give matches I.receive (`R2I`)
        if (Number.isFinite(rec) && rec >= threshold) tokens.add(`I2R|${tid}`);
        if (Number.isFinite(g) && g >= threshold) tokens.add(`R2I|${tid}`);
      }
    };

    const addSexStraight = (tid, r) => {
      const g = Number(r.give);
      const rec = Number(r.receive);
      if (Number.isFinite(g) && g >= threshold) tokens.add(`straight|${tid}|give`);
      if (Number.isFinite(rec) && rec >= threshold) tokens.add(`straight|${tid}|receive`);
    };

    const extractStancePoles = (r) => {
      const adv = (r && r.advocacy) || {};
      const rec = (r && r.receptivity) || {};
      const recIntensity = Number(rec.intensity);
      const hasPositiveRec = Number.isFinite(recIntensity) && recIntensity > 0;
      const poles = [];
      for (const [k, v] of Object.entries(adv)) {
        if (k === "line" || k === "intensity" || k === "poles") continue;
        if (Number.isFinite(Number(v))) poles.push(k);
      }
      return { adv, rec, poles, hasPositiveRec };
    };

    const addStanceStraight = (tid, r) => {
      const { adv, poles } = extractStancePoles(r);
      for (const p of poles) {
        if (Number(adv[p]) >= threshold) tokens.add(`straight|${tid}|${p}`);
      }
    };

    const addStanceCross = (tid, r) => {
      const { adv, rec, poles, hasPositiveRec } = extractStancePoles(r);
      for (const p of poles) {
        const advVal = Number(adv[p]);
        const recVal = Number(rec[p]);
        if (isInitiator) {
          if (advVal >= threshold) tokens.add(`I2R_delib|${tid}|${p}`);
          if (hasPositiveRec && Number.isFinite(recVal) && recVal >= 25) tokens.add(`R2I_delib|${tid}|${p}`);
        } else {
          if (hasPositiveRec && Number.isFinite(recVal) && recVal >= 25) tokens.add(`I2R_delib|${tid}|${p}`);
          if (advVal >= threshold) tokens.add(`R2I_delib|${tid}|${p}`);
        }
      }
    };

    const addStanceMinus = (tid, r) => {
      if (!minusOptIn) return;
      const { adv, rec, poles, hasPositiveRec } = extractStancePoles(r);
      // D031 & Reveal §3: mutual positive finite receptivity is mandatory for productive divergence
      if (!hasPositiveRec) return;
      for (const pi of poles) {
        for (const pj of poles) {
          if (pi === pj) continue;
          const advI = Number(adv[pi]);
          const recJ = Number(rec[pj]);
          if (advI >= threshold && Number.isFinite(recJ) && recJ >= 25) {
            // Ordered pair normalized by Initiator-pole | Responder-pole
            if (isInitiator) {
              tokens.add(`minus|${tid}|${pi}|${pj}`);
            } else {
              tokens.add(`minus|${tid}|${pj}|${pi}`);
            }
          }
        }
      }
    };

    for (const [tid, r] of Object.entries(veilClearedRatings || {})) {
      if (!r || typeof r !== "object") continue;
      // Hard limits / red lines NEVER enter PSI tokens
      const mark = annotations[tid];
      if (mark === "limit" || mark === "redline" || mark === "notinterested") continue;

      if (!isStance) {
        if (op === "cross" || op === "full_arc") addSexCross(tid, r);
        if (op === "straight" || op === "full_arc") addSexStraight(tid, r);
      } else {
        if (op === "straight" || op === "full_arc") addStanceStraight(tid, r);
        if (op === "cross" || op === "full_arc") addStanceCross(tid, r);
        if (op === "minus" || (op === "full_arc" && minusOptIn)) addStanceMinus(tid, r);
      }
    }

    return {
      role: isInitiator ? "I" : "R",
      tokens: Array.from(tokens).sort()
    };
  }

  /**
   * Pad token list to the next multiple of PSI_CARDINALITY_BUCKET (32) with random dummy tokens
   * so peers and relays cannot infer exact rated/Veiled counts (YoBiche Tightening #8).
   */
  function padTokensToBucket(tokens, bucketSize = C.PSI_CARDINALITY_BUCKET) {
    const padded = tokens.slice();
    const target = Math.max(bucketSize, Math.ceil(Math.max(1, padded.length) / bucketSize) * bucketSize);
    while (padded.length < target) {
      padded.push(`__DUMMY__|${Crypto.b64uEncode(Crypto.randomBytes(16))}`);
    }
    return shuffleArray(padded);
  }

  /**
   * Bind pre-exchange commitment directly to the exact blinded point set transmitted
   * (YoBiche Reveal Privacy Refinement #3).
   */
  async function commitBlindedSet(blindedB64List, commitNonceB64 = Crypto.b64uEncode(Crypto.randomBytes(16))) {
    const canonical = blindedB64List.slice().sort().join(",");
    const digest = await Crypto.sha256(`flexcapades-psi-commit-v1|${commitNonceB64}|${canonical}`);
    return {
      commitment: Crypto.b64uEncode(digest),
      commitNonce: commitNonceB64
    };
  }

  async function verifyBlindedSetCommitment(blindedB64List, commitment, commitNonce) {
    const expected = await commitBlindedSet(blindedB64List, commitNonce);
    return expected.commitment === commitment;
  }

  /**
   * Stateful 2-party ECDH-PSI participant.
   */
  class EcdhPsiParticipant {
    constructor(tokenList) {
      this._realTokens = new Set(tokenList);
      this._paddedTokens = padTokensToBucket(tokenList);
      this._scalar = randomScalar();
      this._myBlindedToToken = new Map(); // blindedB64 -> original token (real or dummy)
      this._myBlindedList = null;
      this._myCommitment = null;
      this._peerCommitment = null;
    }

    async prepareRound1() {
      const blindedList = [];
      for (const tok of this._paddedTokens) {
        const pt = await hashTokenToCurve(tok);
        const blinded = encodeCompressedPoint(scalarMul(pt, this._scalar));
        const b64 = Crypto.b64uEncode(blinded);
        this._myBlindedToToken.set(b64, tok);
        blindedList.push(b64);
      }
      this._myBlindedList = shuffleArray(blindedList);
      this._myCommitment = await commitBlindedSet(this._myBlindedList);
      return {
        commitment: this._myCommitment.commitment,
        bucketCount: this._myBlindedList.length
      };
    }

    recordPeerCommitment(peerCommitment) {
      if (!peerCommitment || typeof peerCommitment !== "string") {
        throw new Error("Peer PSI commitment is required before Round 1 exchange");
      }
      this._peerCommitment = peerCommitment;
    }

    revealRound1Message() {
      if (!this._myBlindedList || !this._myCommitment) {
        throw new Error("Call prepareRound1() first");
      }
      return {
        commitNonce: this._myCommitment.commitNonce,
        blinded: this._myBlindedList
      };
    }

    /**
     * Verify peer's Round 1 blinded points against their pre-exchange commitment,
     * enforce cardinality bucket alignment, and double-blind peer's points (`^myScalar`).
     */
    async processPeerRound1AndMakeRound2(peerRound1) {
      if (!this._peerCommitment) {
        throw new Error("Cannot process Round 1 without prior peer commitment");
      }
      if (!Array.isArray(peerRound1.blinded) || peerRound1.blinded.length === 0 || peerRound1.blinded.length % C.PSI_CARDINALITY_BUCKET !== 0) {
        throw new Error("Peer PSI set is not padded to cardinality bucket multiple");
      }
      const ok = await verifyBlindedSetCommitment(peerRound1.blinded, this._peerCommitment, peerRound1.commitNonce);
      if (!ok) {
        throw new Error("ERR_PSI_COMMITMENT_MISMATCH: peer altered token set after commitment");
      }
      const peerDoubleBlinded = [];
      const peerBlindedToDouble = [];
      for (const b64 of peerRound1.blinded) {
        const pt = decodeCompressedPoint(Crypto.b64uDecode(b64));
        const dbl = Crypto.b64uEncode(encodeCompressedPoint(scalarMul(pt, this._scalar)));
        peerDoubleBlinded.push(dbl);
        peerBlindedToDouble.push({ orig: b64, dbl });
      }
      return {
        // Send back tagged pairs so peer can map matching double-blinded points back to their own tokens
        doubleBlindedForPeer: peerBlindedToDouble,
        // Keep our view of peer's double-blinded set locally for intersection
        _peerDoubleSet: new Set(peerDoubleBlinded)
      };
    }

    /**
     * Intersect peer's double-blinded version of OUR tokens against our double-blinded version of PEER's tokens.
     */
    computeIntersection(myDoubleBlindedFromPeer, peerDoubleSet) {
      const matchedTokens = [];
      const matchedTopicIds = new Set();
      for (const entry of myDoubleBlindedFromPeer) {
        if (peerDoubleSet.has(entry.dbl)) {
          const tok = this._myBlindedToToken.get(entry.orig);
          if (tok && !tok.startsWith("__DUMMY__|") && this._realTokens.has(tok)) {
            matchedTokens.push(tok);
            const parts = tok.split("|");
            if (parts.length >= 2) matchedTopicIds.add(parts[1]);
          }
        }
      }
      return {
        matchedTokens: matchedTokens.sort(),
        matchedTopicIds: Array.from(matchedTopicIds).sort()
      };
    }
  }

  return Object.freeze({
    buildOperationTokens,
    padTokensToBucket,
    commitBlindedSet,
    verifyBlindedSetCommitment,
    EcdhPsiParticipant
  });
});

        /* A2 pack registrar (2026-12-06): defined inside the inner
           IIFE, the scope the Scribe/importer fragments occupied
           before they moved to lazy packs. Direct eval runs pack
           source here, so fragments read inner locals and assign the
           outer bridge vars (02a1-pack-bridge.js) exactly as before. */
        window.SX.sxRegisterPack = function(name, code) {
            return eval(code);
        };

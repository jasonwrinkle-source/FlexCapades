        /* A2 pack registrar (2026-12-06): defined inside the inner
           IIFE, the scope the Scribe/importer fragments occupied
           before they moved to lazy packs. A pack file registers a
           function whose body is the fragments wrapped in
           with (__sxPackScope); the scope object's accessors forward
           to the outer+inner IIFE locals (build-bundle.py generates
           the accessor list from the core modules' top-level
           declarations), so fragments read and assign those locals
           exactly as before — with no eval, so a CSP without
           unsafe-eval still loads the packs. */
        window.SX.sxRegisterPack = function(name, register) {
            return register(__sxPackScope);
        };
        var __sxPackScope = {
            /*@@PACK_SCOPE@@*/
        };

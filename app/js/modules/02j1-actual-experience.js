        // Actual placements are never stored in vt, nor part of desired completion.
        let sxActualMode = "desired";
        function sxActualSkin(pid) {
            return String(profileSkins[pid] || window.SX.SX_ACTIVE_SKIN || "").toLowerCase();
        }
        function sxActualCatalog(pid) {
            return window.SXActualAnchors.forSkin(sxActualSkin(pid));
        }
        function sxActualIndividual(pid) {
            return Boolean(pid && pid !== Et && vt[pid] && !sampleProfileFlags[pid] && !ft[pid]);
        }
        function sxActualProfile(pid) {
            return {actualRatings:sxActualRatings[pid] || {},archetype:!sxActualIndividual(pid)};
        }
        function sxActualAttach(payload,pid,options) {
            const map=window.SXActualExperience.serialize(sxActualProfile(pid),sxActualCatalog(pid),options);
            if(Object.keys(map).length)payload.actualRatings=map;
            return payload;
        }
        function sxActualRestore(pid,payload,reveal) {
            if(!reveal && sxActualIndividual(pid))
                sxActualRatings[pid]=window.SXActualExperience.importLayer(payload,sxActualCatalog(pid));
        }
        function sxActualEligible(pid,id) {
            return !sxComparisonActive() && sxActualIndividual(pid) && sxActualSkin(pid)===String(window.SX.SX_ACTIVE_SKIN || "").toLowerCase() &&
                Ke.has(id) && window.SXActualExperience.eligible(sxActualCatalog(pid),id);
        }
        function sxActualEdit(pid,id,value) {
            if(pid!==sxActiveProfileId() || id!==Qr || !sxActualEligible(pid,id))return false;
            const spec=sxActualEligible(pid,id);
            if(value!==null && !spec.choices.line.some(c=>c.value===value))return false;
            const next=window.SXActualExperience.edit(sxActualProfile(pid),id,value===null?null:{anchorVersion:spec.anchorVersion,position:{line:value}},sxActualCatalog(pid));
            sxActualRatings[pid]=next.actualRatings;
            sxTouchProfile(pid);
            return true;
        }
        // A single switch in the placard. The original desired widget stays
        // untouched and is hidden only while editing the actual layer.
        function sxActualPlacard(id,wraps) {
            const menu=document.getElementById("markMenu"), pid=sxActiveProfileId();
            if(!menu)return false;
            let area=document.getElementById("sxActualLayer");
            if(!area){
                area=document.createElement("section");area.id="sxActualLayer";
                const before=document.getElementById("markCanonicalWrap");
                if(!before)return false;
                before.parentNode.insertBefore(area,before);
            }
            area.replaceChildren();
            const spec=sxActualEligible(pid,id);
            area.hidden=!spec;
            if(!spec)return false;
            const buttons=document.createElement("div");buttons.className="topic-flag-toggles";
            for(const mode of ["desired","actual"]){
                const b=document.createElement("button");b.type="button";b.textContent=mode==="desired"?"Desired":"Actual";
                b.setAttribute("aria-pressed",String(sxActualMode===mode));
                b.title=mode==="actual"?"What you experience, not what you endorse or desire.":"Your existing advocacy and receptivity.";
                b.onclick=()=>{if(pid!==sxActiveProfileId()||id!==Qr)return;sxActualMode=mode;sxSyncMarkRatings(id);};
                buttons.append(b);
            }
            area.append(buttons);
            // Numeric overlay is allowed ONLY after a topic has certified
            // common anchor meaning. Current pilot topics are actual-only.
            if(spec.comparable===true) {
                const placement=sxDecodeTopicStance(id,pid);
                const desired=placement.advocacy?.line ?? (placement.lineKnown?placement.line:null);
                const actual=sxActualRatings[pid]?.[id]?.position?.line;
                const shared=document.createElement("div");
                shared.className="mark-description";
                const track=document.createElement("div");track.style.cssText="position:relative;height:2.5em;margin:0 8px;border-bottom:1px solid currentColor";
                for(const [mode,value,mark] of [["desired",desired,"●"],["actual",actual,"◆"]]){
                    if(typeof value!=="number" || !Number.isFinite(value) || value < -100 || value > 100)continue;
                    const item=document.createElement("span");item.textContent=mark+" "+(mode==="desired"?"Desired":"Actual");
                    item.style.cssText="position:absolute;left:"+((value+100)/2)+"%;top:"+(mode==="desired"?"0":"1.2em")+";transform:translateX(-50%);white-space:nowrap;pointer-events:none";
                    item.setAttribute("aria-label",mode+" "+value);track.append(item);
                }
                shared.append(track);area.append(shared);
            }
            if(sxActualMode!=="actual")return false;
            wraps.forEach(w=>{if(w)w.hidden=true;});
            const intensity=document.getElementById("markLinearIntensityBox");if(intensity)intensity.hidden=true;
            const prompt=document.createElement("p");prompt.className="mark-description";prompt.textContent=spec.prompt;area.append(prompt);
            const row=document.createElement("div");row.className="mark-rating";
            const choices=spec.choices.line;
            const value=sxActualRatings[pid]?.[id]?.position?.line;
            const selected=choices.find(c=>c.value===value);
            const label=document.createElement("span");label.textContent=spec.labels.line;row.append(label);
            // An unselected radio button is genuinely unknown; no false
            // midpoint marker. Discrete/binary anchors do not invent a
            // numeric intermediate. Same slot as existing widget.
            const group=document.createElement("div");group.setAttribute("role","group");group.setAttribute("aria-label",spec.labels.line);
            for(const choice of choices){
                const b=document.createElement("button");b.type="button";b.textContent=choice.label;b.className="action-btn compact";
                b.setAttribute("aria-pressed",String(selected===choice));
                b.onclick=()=>{if(sxActualEdit(pid,id,choice.value))sxSyncMarkRatings(id);};
                group.append(b);
            }
            row.append(group);
            const out=document.createElement("output");out.textContent=selected?selected.label:"Unrated / not applicable";row.append(out);
            const clear=document.createElement("button");clear.type="button";clear.textContent="Clear";clear.onclick=()=>{if(sxActualEdit(pid,id,null))sxSyncMarkRatings(id);};row.append(clear);
            area.append(row);
            const help=document.createElement("small");help.textContent="Optional lived experience. Already tried is separate. No numerical comparison with desired ratings.";area.append(help);
            return true;
        }

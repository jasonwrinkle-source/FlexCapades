/* Optional reusable actual-experience editor. It has no effect unless
 * mounted for a canonical approved actual-experience topic. */
"use strict";
(function(root){
    function mount(container,{api,catalog,id,profile,onChange}) {
        const spec=api.eligible(catalog,id);
        if (!spec || !container || typeof onChange !== "function" || !spec.prompt ||
            !spec.labels || spec.axes.some(k=>!spec.labels[k])) return false;
        if (profile.archetype || profile.sampleKind==="archetype" || profile.pairKind || profile.blind) return false;
        const doc=container.ownerDocument;
        const box=doc.createElement("fieldset");
        const legend=doc.createElement("legend"); legend.textContent="Actual experience (optional)"; box.append(legend);
        const explanation=doc.createElement("p");
        explanation.textContent="What you currently experience, not what you endorse or want. Already tried only records whether you have ever experienced something.";
        box.append(explanation);
        const prompt=doc.createElement("p"); prompt.textContent=spec.prompt; box.append(prompt);
        let current=profile;
        const position=()=>api.normalizeMap(current.actualRatings,catalog)[id]?.position || {};
        function change(k,value) {
            const next={...position()};
            if(value===null) delete next[k]; else next[k]=value;
            current=api.edit(current,id,Object.keys(next).length?{anchorVersion:spec.anchorVersion,position:next}:null,catalog);
            onChange(current);
        }
        for(const k of spec.axes){
            const label=doc.createElement("label");label.textContent=spec.labels[k];
            const input=doc.createElement("select");
            const unknown=doc.createElement("option");unknown.value="";unknown.textContent="Unknown / not applicable";input.append(unknown);
            // Approved anchors supply their own numeric choice labels;
            // never infer the meaning of a midpoint or a negative value.
            const choices=spec.choices?.[k] || [];
            for(const choice of choices){
                if(!api.normalizePlacement({anchorVersion:spec.anchorVersion,position:{[k]:choice.value}},spec) || typeof choice.label!=="string")continue;
                const opt=doc.createElement("option");opt.value=String(choice.value);opt.textContent=choice.label;input.append(opt);
            }
            if(position()[k]!==undefined)input.value=String(position()[k]);
            input.addEventListener("change",()=>change(k,input.value===""?null:Number(input.value)));
            label.append(input);box.append(label);
        }
        container.append(box);return true;
    }
    if(typeof module==="object"&&module.exports)module.exports={mount};else root.SXActualExperienceEditor={mount};
})(typeof window==="object"?window:globalThis);

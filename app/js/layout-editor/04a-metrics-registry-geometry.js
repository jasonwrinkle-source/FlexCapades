    // "as rendered" reads the LIVE DRAWING (DOM/SVG geometry) and is
    // only meaningful after a paint; "as last solved" reads the
    // bundle's delivered-geometry registry (dkLastBranches, via
    // window.__sxCrossingMeasure) and reflects the last solve whether
    // or not it has painted. The two can disagree mid-interaction.
    // They are deliberately NOT converged: the drawing metrics need
    // the drawing itself, and the crossing number must not take a
    // repaint dependency — so the substrate is documented per entry
    // instead, on the line above each register() call.
    var LayoutMetrics={defs:{},order:[],register:function(id,def){if(!id||!def||typeof def.compute!=='function')return;def.id=id;if(!this.defs[id])this.order.push(id);this.defs[id]=def;},get:function(id){return this.defs[id]||null;},ids:function(){return this.order.slice();}};
    window.LayoutMetrics=LayoutMetrics;
    // F7 substrate: AS RENDERED — live tap-target boxes in the drawing.
    LayoutMetrics.register('z90',{label:'Zoom needed for tappable buttons',tooltip:'How far you would need to zoom in before almost all of the give/receive buttons are big enough to tap comfortably. Lower is better. At the baked defaults (text 120, centre 90) the measured whole-map reading is 12.6×.',compute:function(ctx,done,isCancelled){var els=document.querySelectorAll(z90Selector()),inv=metricWorldFrame(),fitScale=metricFitScale(),needs=[],i=0;function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}function chunk(){if(isCancelled())return;var end=Math.min(els.length,i+120);for(;i<end;i++){var box=metricTagWorldBox(inv,els[i]);if(!box)continue;needs.push(44/(fitScale*Math.min(box.width,box.height)))}if(i<els.length)defer();else{var v=z90Percentile(needs);done({value:v,text:v.toFixed(1)+'×'})}}defer()}});
    // Spoke collision area (xAreaCross), ported from tune-measure-area.js:
    // sum over proper spoke-spoke crossings of salience =
    // min(t,1-t)*lenA * min(u,1-u)*lenB * sin(theta) — 0 at segment
    // endpoints (root/tip nicks vanish), maximal for mid-segment
    // perpendicular crossings of long spokes. Crossings whose two spokes
    // belong to the same top-level branch are excluded: this is the
    // CROSS-branch clutter number. Sub-threshold salience (< 1 px²) is
    // ignored, matching MIN_X_AREA in the headless tool. Metrics
    // rebuild, Edit 2: measured in WORLD coordinates (the world node
    // walk below), so the px² are world px²; endpoint exclusion is
    // structural (segments sharing an endpoint node never pair).
    function topBranchKey(key){
      if(!key)return null;
      var branches=branchNames(),i;
      for(i=0;i<branches.length;i++)if(branches[i]===key)return branches[i];
      if(key.indexOf("cat-")===0){var slug=key.slice(4);for(i=0;i<branches.length;i++)if(slugify(branches[i])===slug)return branches[i];}
      if(key.indexOf("subcategory-")===0){var rest=key.slice(12);for(i=0;i<branches.length;i++){var bs=slugify(branches[i]);if(rest===bs||rest.indexOf(bs+"-")===0)return branches[i]}}
      var tax=taxonomy();
      if(tax&&tax.categories){
        for(i=0;i<tax.categories.length;i++){
          var cat=tax.categories[i];
          if(cat.id===key||cat.name===key||slugify(cat.name)===key)return cat.name;
          var subs=cat.subcategories||[];
          for(var j=0;j<subs.length;j++){
            if(subs[j].id===key||subs[j].name===key||slugify(subs[j].name)===key)return cat.name;
          }
        }
      }
      var entry=topicEntry(key);
      if(entry&&entry.category)return entry.category;
      if(key.indexOf("topic-")===0){var trest=key.slice(6);for(i=0;i<branches.length;i++){var bs2=slugify(branches[i]);if(trest.indexOf(bs2+"-")===0)return branches[i]}}
      return null;
    }
    function subcloudKey(key){
      if(!key)return null;
      var tax=taxonomy(),i,j;
      if(tax&&tax.categories){
        for(i=0;i<tax.categories.length;i++){
          var subs=tax.categories[i].subcategories||[];
          for(j=0;j<subs.length;j++){
            if(subs[j].id===key||subs[j].name===key||slugify(subs[j].name)===key)return subs[j].name;
            if(key.indexOf("subcategory-")===0&&key.slice(12)===slugify(subs[j].name))return subs[j].name;
          }
        }
      }
      var entry=topicEntry(key);
      if(entry&&entry.subcategory)return entry.subcategory;
      return null;
    }
    function segMetrics(ax1,ay1,ax2,ay2,bx1,by1,bx2,by2){
      var dxA=ax2-ax1,dyA=ay2-ay1,dxB=bx2-bx1,dyB=by2-by1;
      var lenA=Math.hypot(dxA,dyA),lenB=Math.hypot(dxB,dyB);
      if(lenA<1e-9||lenB<1e-9)return null;
      var d=dxA*dyB-dyA*dxB;
      if(Math.abs(d)<1e-9*lenA*lenB)return null;
      var t=((bx1-ax1)*dyB-(by1-ay1)*dxB)/d;
      var u=((bx1-ax1)*dyA-(by1-ay1)*dxA)/d;
      return{t:t,u:u,lenA:lenA,lenB:lenB,sinTheta:Math.abs(d)/(lenA*lenB)};
    }
    // RESTORED (2026-10-29): the xAreaCross area metric registration is
    // live again per Jason's ruling reversing the dropdown part of #4.
    // Observation only — nothing is decided on this metric; every gate
    // still runs on the crossing number. The graze term inside E is a
    // separate, decision-side use of area and stays untouched.
    // F7 substrate: AS RENDERED — live line geometry in the drawing.
    LayoutMetrics.register('xareacross',{label:'Area where lines cross',tooltip:'Total area covered by lines from different branches crossing over each other. Lower looks cleaner.',compute:function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      if(!svg){done({value:0,text:"0 px²"});return}
      var np=metricNodePositionsWorld(svg),segs=cloudSegs(np);
      var sum=0,i=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(segs.length,i+16);
        for(;i<end;i++){
          var s=segs[i];
          for(var j=i+1;j<segs.length;j++){
            var t=segs[j];
            if(metricSegsShareNode(s,t))continue;
            var mm=segMetrics(s.a.x,s.a.y,s.b.x,s.b.y,t.a.x,t.a.y,t.b.x,t.b.y);
            if(!mm||mm.t<=0||mm.t>=1||mm.u<=0||mm.u>=1)continue;
            var sal=Math.min(mm.t,1-mm.t)*mm.lenA*Math.min(mm.u,1-mm.u)*mm.lenB*mm.sinTheta;
            if(sal<1)continue;
            if(s.branch!=null&&s.branch===t.branch)continue;
            sum+=sal;
          }
        }
        if(i<segs.length)defer();
        else done({value:sum,text:String(Math.round(sum)).replace(/\B(?=(\d{3})+(?!\d))/g,",")+" px²"});
      }
      defer();
    }});
    // Shared node-position walk for the three metrics added in Build
    // 2026-10-19_1152 (same geometry source as updateScores / xareacross):
    // visible node-group icons in screen space, plus the map center
    // resolved through the layer CTM with a category-centroid fallback.
    function metricNodePositions(svg){return MetricGeometry.nodePositions(svg,false)}
    // World-frame twin of metricNodePositions (Metrics rebuild,
    // Edit 2): the same node enumeration — visible node-group icons,
    // with NO screen-size gate: a node is included whenever its icon
    // element exists — but every position is the icon rect center
    // converted to WORLD coordinates through the inverse layer CTM
    // captured once per call (metricWorldFrame / metricWorldPoint),
    // and the center is the layer-space center itself, exactly
    // {x:900, y:620}. If the CTM is unavailable the positions fall
    // back to the raw icon centers and the center to the category
    // centroid of those positions. metricNodePositions itself stays
    // in screen space: metricCloudCenters' overlay anchors use it.
    function metricNodePositionsWorld(svg){return MetricGeometry.nodePositions(svg,true)}
    function metricSegs(np){
      var segs=[];
      np.keys.forEach(function(k){var pk=parentKeyFor(k),a=pk?np.pos[pk]:(k.indexOf("cat-")===0?np.center:null);if(a&&np.pos[k])segs.push({key:k,parent:pk||null,a:a,b:np.pos[k]})});
      return segs;
    }
    // Structural endpoint sharing between two metric segments: they
    // share an endpoint NODE when their child keys are equal, when
    // one's child key is the other's parent key, or when their
    // parent keys are equal (two null parents are both the world
    // center, so category segments share it). Replaces the old
    // 0.6px same-point epsilon tests in the world-frame metrics.
    function metricSegsShareNode(s,t){return s.key===t.key||s.key===t.parent||t.key===s.parent||s.parent===t.parent}
    // Actual rendered stroke width, in layer/user units, of the
    // spoke drawn for a segment's child key (Metrics rebuild,
    // Edit 2): the child node-group's .topic-stem — the path whose
    // geometry the renderer maintains as exactly this segment, and
    // the element the app itself flags as the spoke — falling back
    // to the .hanky-midline carried by the child's spoke underlay
    // item (or by the group itself when the underlay move did not
    // run). The width is the element's stroke-width VALUE in user
    // units (the stroke-width attribute first, then the computed
    // style) — never a screen-px measurement. 0 when no stroked
    // spoke element is found for the key.
    function metricSpokeWidth(svg,key){
      if(!svg||!key)return 0;
      var el=null,g=svg.querySelector('.node-group[data-layout-key="'+key+'"]');
      if(g)el=g.querySelector(":scope > .topic-stem");
      if(!el){
        var u=svg.querySelector('.spoke-underlay-item[data-spoke-for="'+key+'"]');
        var host=u||g;
        if(host)el=host.querySelector(".hanky-midline");
      }
      if(!el)return 0;
      var w=parseFloat(el.getAttribute("stroke-width"));
      if(!(w>0)){try{w=parseFloat(window.getComputedStyle(el).strokeWidth)}catch(e){w=0}}
      return w>0?w:0;
    }
    function metricPxText(v){return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,",")+" px²"}
    // Length of the part of segment a-b that lies inside rect r
    // (Liang–Barsky parametric clip), in screen pixels.
    function segLenInRect(ax,ay,bx,by,r){
      var dx=bx-ax,dy=by-ay,t0=0,t1=1,i,t;
      var p=[-dx,dx,-dy,dy],q=[ax-r.left,r.right-ax,ay-r.top,r.bottom-ay];
      for(i=0;i<4;i++){
        if(Math.abs(p[i])<1e-9){if(q[i]<0)return 0;continue}
        t=q[i]/p[i];
        if(p[i]<0){if(t>t1)return 0;if(t>t0)t0=t}else{if(t<t0)return 0;if(t<t1)t1=t}
      }
      return t1>t0?(t1-t0)*Math.hypot(dx,dy):0;
    }
    // Label crowding area (Metrics rebuild, Edit 2 — measured in
    // WORLD coordinates): total label-label overlap area (rect-rect
    // intersection of world boxes, pair terms under 0.5 world px²
    // discarded) plus label-spoke overlap (length of spoke inside a
    // label's world box, times that spoke's ACTUAL rendered stroke
    // width in world units; terms under 0.5 world px² discarded).
    // Labels are ALL rendered labels whose id is a visible node key
    // from the world walk — no screen-size admission gate. A label's
    // own spoke (segment child key === label id) is excluded.
    // Chunked over labels via requestIdleCallback.
    // RESTORED (2026-10-29): the labelcrowd registration is live again
    // per Jason's ruling reversing the dropdown part of #4.
    // Observation only — nothing decided on it.
    // F7 substrate: AS RENDERED — live label boxes in the drawing.
    LayoutMetrics.register('labelcrowd',{label:'Crowded labels area',tooltip:'Total area where labels overlap each other or sit on top of lines. Lower is easier to read.',compute:function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      if(!svg){done({value:0,text:"0 px²"});return}
      var np=metricNodePositionsWorld(svg),segs=metricSegs(np);
      segs.forEach(function(sg){sg.w=metricSpokeWidth(svg,sg.key)});
      var visibleKeys={};np.keys.forEach(function(k){visibleKeys[k]=true});
      var inv=metricWorldFrame(),labels=[],seenLabel={};
      Array.prototype.forEach.call(svg.querySelectorAll(".category-label,.map-label"),function(el){
        var id=el.getAttribute("data-id")||el.getAttribute("data-topic-id");
        if(!id||!visibleKeys[id]||seenLabel[id])return;
        var box=metricWorldBox(inv,el.getBoundingClientRect());if(!box)return;
        seenLabel[id]=true;labels.push({id:id,rect:box});
      });
      var sum=0,li=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(labels.length,li+20),i,j;
        for(i=li;i<end;i++){
          var ra=labels[i].rect;
          for(j=i+1;j<labels.length;j++){
            var rb=labels[j].rect;
            var iw=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left);
            var ih=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);
            if(iw>0&&ih>0){var area=iw*ih;if(area>=0.5)sum+=area}
          }
          for(j=0;j<segs.length;j++){
            var sg=segs[j];if(sg.key===labels[i].id)continue;
            var term=segLenInRect(sg.a.x,sg.a.y,sg.b.x,sg.b.y,ra)*sg.w;
            if(term>=0.5)sum+=term;
          }
        }
        li=end;
        if(li<labels.length)defer();
        else done({value:sum,text:metricPxText(sum)});
      }
      defer();
    }});
    // Overlapping buttons (Metrics rebuild, Edit 1): count pairs of
    // direction controls whose VISIBLE tag boxes (.direction-tag-bg)
    // intersect with positive area in world coordinates — touching
    // edges do not count. A topic's own give and receive are designed
    // adjacency and never count: a pair qualifies only when the two
    // controls' topic ids (data-id) differ. Cross-branch pairs count
    // toward this global total. Chunked over rows via
    // requestIdleCallback.
    // F7 substrate: AS RENDERED — live button boxes in the drawing.
    LayoutMetrics.register('slideroverlap',{label:'Overlapping buttons',tooltip:'How many pairs of give/receive buttons are overlapping right now. Lower is better.',compute:function(ctx,done,isCancelled){
      var items=metricDirectionItems(),count=0,row=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(items.length,row+40),i,j;
        for(i=row;i<end;i++)for(j=i+1;j<items.length;j++){
          if(items[i].id!==items[j].id&&metricBoxesOverlap(items[i].box,items[j].box))count++;
        }
        row=end;
        if(row<items.length)defer();
        else done({value:count,text:String(count).replace(/\B(?=(\d{3})+(?!\d))/g,",")+" pairs"});
      }
      defer();
    }});
    // Minimum arc separation (Metrics rebuild, Edit 3 — replaces the
    // old angle-based 'angulargap'; the registry id stays 'angulargap'
    // because persisted editor state stores it): the tightest spacing
    // between two neighbouring give/receive controls on the same ring,
    // measured along the ring in world (map) units. Population: the
    // direction controls from z90Selector(), each positioned at the
    // center of its visible tag box (.direction-tag-bg) in world
    // coordinates (metricDirectionItems). Each control's hub is its
    // topic's PARENT NODE — the subcategory node when the topic sits
    // under a subcategory, else the category node — resolved through
    // parentKeyFor (the same linkage metricSegs uses); if the parent
    // cannot be resolved, fall back to the topic's category node; if
    // that also fails, skip the control. Hub center = the hub node's
    // world icon center from the world node walk. Per hub: order the
    // controls by bearing atan2(dy,dx) around the hub center; for each
    // cyclically adjacent pair, s = r̄ · Δθ with Δθ the wrap-aware
    // bearing difference in (0, 2π) and r̄ the pair's mean distance
    // from the hub center; the hub's value is the minimum s. Hubs
    // with fewer than 2 controls contribute nothing. Shared by the
    // global compute() and the per-branch clouds() below; returns
    // {hubKey: minArcSep} for qualifying hubs only.
    function metricArcHubMins(items,np){
      var byHub={};
      items.forEach(function(it){
        if(!it.id)return;
        var hubKey=parentKeyFor(it.id);
        if(!hubKey||!np.pos[hubKey]){var br=topBranchKey(it.id);hubKey=br?"cat-"+slugify(br):null}
        if(!hubKey||!np.pos[hubKey])return;
        var cx=(it.box.left+it.box.right)/2,cy=(it.box.top+it.box.bottom)/2;
        (byHub[hubKey]=byHub[hubKey]||[]).push({x:cx,y:cy});
      });
      var mins={};
      Object.keys(byHub).forEach(function(hk){
        var pts=byHub[hk];if(pts.length<2)return;
        var hc=np.pos[hk];
        var arr=pts.map(function(p){var dx=p.x-hc.x,dy=p.y-hc.y;return{a:Math.atan2(dy,dx),r:Math.hypot(dx,dy)}});
        arr.sort(function(x,y){return x.a-y.a});
        var best=null;
        for(var i=0;i<arr.length;i++){
          var q=arr[(i+1)%arr.length];
          var dth=(i+1<arr.length)?q.a-arr[i].a:q.a+2*Math.PI-arr[i].a;
          var s=(arr[i].r+q.r)/2*dth;
          if(best===null||s<best)best=s;
        }
        if(best!==null)mins[hk]=best;
      });
      return mins;
    }
    // F7 substrate: AS RENDERED — live button positions in the drawing.
    LayoutMetrics.register('angulargap',{label:'Tightest control spacing',tooltip:'The tightest spacing between two neighbouring give/receive buttons on the same ring, measured along the ring in map units. Bigger means roomier.',compute:function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      var np=svg?metricNodePositionsWorld(svg):{pos:{},keys:[],center:null};
      var items=metricDirectionItems();
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var mins=metricArcHubMins(items,np),best=null;
        Object.keys(mins).forEach(function(hk){if(best===null||mins[hk]<best)best=mins[hk]});
        if(best===null)done({value:0,text:"–"});
        else{var v=Math.round(best*10)/10;done({value:v,text:v.toFixed(1)+" px"})}
      }
      defer();
    }});
    // Per-cloud (local) metric layer (Build 2026-10-19 — header
    // three-layer readout): each metric may define clouds(ctx, done,
    // isCancelled) returning {cloudName:{value,text}} plus agg
    // ('avg'|'sum'|'min') and aggFmt(v). A cloud is one top-level
    // branch's kink cloud. Locals count within-cloud evidence;
    // cross-cloud crossings/pairs split half/half between the two
    // clouds involved, so the aggregate of locals is its own number,
    // distinct from the true global score in the metric's compute().
    function cloudSegs(np){var segs=metricSegs(np);segs.forEach(function(s){s.branch=topBranchKey(s.key)});return segs}
    // Direction controls (the give/receive sliders) are NOT nested in a
    // .node-group — they render in a flat overlay layer — so resolve a
    // slider's cloud from its own data-id (a topic id) first, falling
    // back to an ancestor node-group key when there is one.
    function cloudOfEl(el){var key=el.getAttribute("data-id");if(key)return topBranchKey(key);var g=el.closest?el.closest(".node-group[data-layout-key]"):null;return g?topBranchKey(g.getAttribute("data-layout-key")):null}
    function subcloudOfEl(el){var key=el.getAttribute("data-id");if(key)return subcloudKey(key);var g=el.closest?el.closest(".node-group[data-layout-key]"):null;return g?subcloudKey(g.getAttribute("data-layout-key")):null}
    LayoutMetrics.defs.z90.clouds=function(ctx,done,isCancelled){
      var els=document.querySelectorAll(z90Selector()),inv=metricWorldFrame(),fitScale=metricFitScale(),byCloud={},i=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(els.length,i+120);
        for(;i<end;i++){
          var box=metricTagWorldBox(inv,els[i]);if(!box)continue;
          var c=cloudOfEl(els[i]);
          if(!c)continue;
          (byCloud[c]=byCloud[c]||[]).push(44/(fitScale*Math.min(box.width,box.height)));
        }
        if(i<els.length)defer();
        else{var out={};Object.keys(byCloud).forEach(function(c){var v=z90Percentile(byCloud[c].slice());out[c]={value:v,text:v.toFixed(1)+"×"}});done(out)}
      }
      defer();
    };
    // RESTORED (2026-10-29): the per-cloud xAreaCross walk is live again
    // per Jason's ruling reversing the dropdown part of #4. (The cascade
    // report's secondary readout and deknotter.measureCloudArea in the
    // bundle remain retired — #4 stands there.)
    LayoutMetrics.defs.xareacross.clouds=function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      if(!svg){done({});return}
      var np=metricNodePositionsWorld(svg),segs=cloudSegs(np),tot={};
      branchNames().forEach(function(name){tot[name]=0});
      function add(c,v){if(c)tot[c]=(tot[c]||0)+v}
      var i=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(segs.length,i+16);
        for(;i<end;i++){
          var s=segs[i];
          for(var j=i+1;j<segs.length;j++){
            var t=segs[j];
            if(metricSegsShareNode(s,t))continue;
            var mm=segMetrics(s.a.x,s.a.y,s.b.x,s.b.y,t.a.x,t.a.y,t.b.x,t.b.y);
            if(!mm||mm.t<=0||mm.t>=1||mm.u<=0||mm.u>=1)continue;
            var sal=Math.min(mm.t,1-mm.t)*mm.lenA*Math.min(mm.u,1-mm.u)*mm.lenB*mm.sinTheta;
            if(sal<1)continue;
            if(s.branch!=null&&s.branch===t.branch)continue;
            if(s.branch&&t.branch){add(s.branch,sal/2);add(t.branch,sal/2)}
            else if(s.branch||t.branch)add(s.branch||t.branch,sal);
          }
        }
        if(i<segs.length)defer();
        else{var out={};Object.keys(tot).forEach(function(c){out[c]={value:tot[c],text:metricPxText(tot[c])}});done(out)}
      }
      defer();
    };
    // RESTORED (2026-10-29): the per-cloud label-crowding walk is live
    // again per Jason's ruling reversing the dropdown part of #4.
    LayoutMetrics.defs.labelcrowd.clouds=function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      if(!svg){done({});return}
      var np=metricNodePositionsWorld(svg),segs=metricSegs(np);
      segs.forEach(function(sg){sg.w=metricSpokeWidth(svg,sg.key)});
      var visibleKeys={};np.keys.forEach(function(k){visibleKeys[k]=true});
      var inv=metricWorldFrame(),labels=[],seenLabel={};
      Array.prototype.forEach.call(svg.querySelectorAll(".category-label,.map-label"),function(el){
        var id=el.getAttribute("data-id")||el.getAttribute("data-topic-id");
        if(!id||!visibleKeys[id]||seenLabel[id])return;
        var box=metricWorldBox(inv,el.getBoundingClientRect());if(!box)return;
        seenLabel[id]=true;labels.push({id:id,cloud:topBranchKey(id),rect:box});
      });
      var tot={};
      branchNames().forEach(function(name){tot[name]=0});
      function add(c,v){if(c)tot[c]=(tot[c]||0)+v}
      var li=0;
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(labels.length,li+20),i,j;
        for(i=li;i<end;i++){
          var ra=labels[i].rect,ca=labels[i].cloud;
          for(j=i+1;j<labels.length;j++){
            var rb=labels[j].rect;
            var iw=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left);
            var ih=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);
            if(iw>0&&ih>0){var area=iw*ih;if(area>=0.5&&ca&&ca===labels[j].cloud)add(ca,area)}
          }
          for(j=0;j<segs.length;j++){
            var sg=segs[j];if(sg.key===labels[i].id)continue;
            var term=segLenInRect(sg.a.x,sg.a.y,sg.b.x,sg.b.y,ra)*sg.w;
            if(term>=0.5)add(ca,term);
          }
        }
        li=end;
        if(li<labels.length)defer();
        else{var out={};Object.keys(tot).forEach(function(c){out[c]={value:tot[c],text:metricPxText(tot[c])}});done(out)}
      }
      defer();
    };
    LayoutMetrics.defs.slideroverlap.clouds=function(ctx,done,isCancelled){
      var items=metricDirectionItems(),tot={},row=0;
      branchNames().forEach(function(name){tot[name]=0});
      items.forEach(function(p){if(p.branch&&tot[p.branch]===undefined)tot[p.branch]=0});
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var end=Math.min(items.length,row+40),i,j;
        for(i=row;i<end;i++)for(j=i+1;j<items.length;j++){
          if(items[i].branch&&items[i].branch===items[j].branch&&items[i].id!==items[j].id&&metricBoxesOverlap(items[i].box,items[j].box))tot[items[i].branch]++;
        }
        row=end;
        if(row<items.length)defer();
        else{var out={};Object.keys(tot).forEach(function(c){out[c]={value:tot[c],text:String(tot[c])}});done(out)}
      }
      defer();
    };
    // Per-branch minimum arc separation: the minimum over the
    // branch's hubs (a hub's branch = topBranchKey of the hub's
    // layout key). A branch with no qualifying hub emits nothing.
    LayoutMetrics.defs.angulargap.clouds=function(ctx,done,isCancelled){
      var svg=(ctx&&ctx.svg)||document.getElementById("mapSvg");
      var np=svg?metricNodePositionsWorld(svg):{pos:{},keys:[],center:null};
      var items=metricDirectionItems();
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var mins=metricArcHubMins(items,np),out={};
        Object.keys(mins).forEach(function(hk){
          var br=topBranchKey(hk);if(!br)return;
          if(!out[br]||mins[hk]<out[br].value){var v=Math.round(mins[hk]*10)/10;out[br]={value:mins[hk],text:v.toFixed(1)+" px"}}
        });
        done(out);
      }
      defer();
    };
    // Crossing number (Fleet2 Item2): the SCC v2 hybrid energy E from
    // the Stage 1 anneal port — the crossing term (the chord of a
    // foreign midline inside a topic's Spoke Crossing Capsule, in
    // font-size units) plus the graze term (capsule-overlap area over
    // font squared, for pairs 1–2 font sizes apart) plus the
    // inner-intersection count. The geometry and predicates live in
    // the port; this registration only calls the port's read-only
    // readout (window.__sxCrossingMeasure), which builds the current
    // solved state with the port's own sxSccBuild + sxFullEval and
    // aggregates the port's pair maps per cloud: crossing to the
    // victim topic's cloud, graze split half/half, an inner crossing
    // attributed to both participants' clouds — so the per-cloud
    // values sum to the global E plus the inner count. Dropdown
    // placement: directly after z90 — overlap stays first (and the
    // default selection), z90 second, and this newly designated
    // judged metric ranks ahead of the remaining readability counts.
    function crossingText(v){return String(Math.round(v*100)/100)}
    function crossingReadout(){try{return typeof window.__sxCrossingMeasure==="function"?window.__sxCrossingMeasure():null}catch(e){return null}}
    // F7 substrate: AS LAST SOLVED — delivered-geometry registry via window.__sxCrossingMeasure; no drawing read, no repaint dependency.
    LayoutMetrics.register('crossingnumber',{label:'Crossing number',tooltip:'The hybrid crossing number the map is judged by: foreign lines cutting through each topic\u2019s spoke capsule, plus near-miss graze overlap, plus inner line intersections — all on the SCC v2 geometry, in font-size units. Lower is better.',compute:function(ctx,done,isCancelled){
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){if(isCancelled())return;var m=crossingReadout();if(!m){done({value:0,text:"–"});return}done({value:m.E,text:crossingText(m.E)})}
      defer();
    }});
    LayoutMetrics.defs.crossingnumber.clouds=function(ctx,done,isCancelled){
      function defer(){if(window.requestIdleCallback)window.requestIdleCallback(chunk,{timeout:250});else SexcapadesRuntime.TimerManager.setTimeout(chunk,0)}
      function chunk(){
        if(isCancelled())return;
        var m=crossingReadout();
        if(!m){done({});return}
        var out={};
        Object.keys(m.clouds||{}).forEach(function(c){out[c]={value:m.clouds[c],text:crossingText(m.clouds[c])}});
        if(m.subclouds){
          Object.keys(m.subclouds).forEach(function(sc){
            if(m.subclouds[sc]>0){out[sc]={value:m.subclouds[sc],text:crossingText(m.subclouds[sc])}}
          });
        }
        done(out)
      }
      defer();
    };
    // World-frame helpers (Metrics rebuild, Edit 1): the rebuilt
    // metrics measure in map (world) coordinates, never raw screen
    // pixels, so a reading cannot depend on the camera at measure
    // time. metricWorldFrame() captures the inverse of #mapLayer's
    // screen CTM ONCE per measurement run (guarded null like
    // metricScreenToWorld below); metricWorldBox() converts a
    // getBoundingClientRect into a world axis-aligned box by pushing
    // its (left,top) and (right,bottom) corners through that inverse
    // with DOMPoint and taking min/max per axis; metricWorldPoint()
    // is the rect-center point version.
    // F4 (layout-editor refactor): ONE geometry helper set,
    // MetricGeometry, is now the shared home of the world-frame
    // helpers. inverseFrame() is the single #mapLayer screen-transform
    // accessor: the inverse of the layer's screen CTM, or null when
    // the layer is absent, has no CTM, or reading it throws — the
    // guarded-null contract metricWorldFrame and metricScreenToWorld
    // each had. screenToWorld() converts one screen point through
    // that same accessor (its former body fetched and inverted the
    // transform itself; the values in every case, nulls included, are
    // the ones it returned). worldBox / worldPoint / tagWorldBox are
    // the rect converters, directionItems() is the direction-control
    // walk, and nodePositions() is the ONE node-position walk,
    // parameterized by coordinate space: world=false reproduces
    // metricNodePositions (screen space, the icon-size gate, the CTM
    // center with the category-centroid fallback); world=true
    // reproduces metricNodePositionsWorld (no size gate, positions
    // converted through the inverse frame captured once per call with
    // a raw-center fallback, and the layer center {x:900, y:620}
    // itself when the frame exists). No coordinate math changed —
    // only its organization. The pre-refactor global names stay
    // callable as the wrappers beneath the module.
    var MetricGeometry={
      inverseFrame:function(){var layer=document.getElementById("mapLayer");try{var m=layer?layer.getScreenCTM():null;if(m)return m.inverse()}catch (e) { __sxErrLog("04-metrics-engine:530", e); }return null},
      screenToWorld:function(x,y){var inv=MetricGeometry.inverseFrame();if(!inv)return null;try{return new DOMPoint(x,y).matrixTransform(inv)}catch (e) { __sxErrLog("04-metrics-engine:531", e); }return null},
      worldBox:function(inv,rect){if(!inv||!rect)return null;try{var p1=new DOMPoint(rect.left,rect.top).matrixTransform(inv),p2=new DOMPoint(rect.right,rect.bottom).matrixTransform(inv);var left=Math.min(p1.x,p2.x),right=Math.max(p1.x,p2.x),top=Math.min(p1.y,p2.y),bottom=Math.max(p1.y,p2.y);return{left:left,top:top,right:right,bottom:bottom,width:right-left,height:bottom-top}}catch(e){return null}},
      worldPoint:function(inv,rect){if(!inv||!rect)return null;try{return new DOMPoint(rect.left+rect.width/2,rect.top+rect.height/2).matrixTransform(inv)}catch(e){return null}},
      tagWorldBox:function(inv,el){var tag=el&&el.querySelector?el.querySelector(".direction-tag-bg"):null;if(!tag)return null;var box=MetricGeometry.worldBox(inv,tag.getBoundingClientRect());if(!box||!(box.width>0)||!(box.height>0))return null;return box},
      directionItems:function(){var els=document.querySelectorAll(z90Selector()),inv=MetricGeometry.inverseFrame(),items=[],i;for(i=0;i<els.length;i++){var box=MetricGeometry.tagWorldBox(inv,els[i]);if(!box)continue;items.push({box:box,id:els[i].getAttribute("data-id"),branch:cloudOfEl(els[i])})}return items},
      nodePositions:function(svg,world){
        var inv=world?MetricGeometry.inverseFrame():null,pos={},keys=[];
        Array.prototype.forEach.call(svg.querySelectorAll(".node-group[data-layout-key]:not(.is-hidden)"),function(g){
          var key=g.getAttribute("data-layout-key");if(!key||pos[key])return;
          var icon=g.querySelector(".branch-icon, .topic-icon");if(!icon)return;
          var r=icon.getBoundingClientRect();
          if(world){
            var p=inv?MetricGeometry.worldPoint(inv,r):null;
            if(p)pos[key]={x:p.x,y:p.y};
            else pos[key]={x:r.left+r.width/2,y:r.top+r.height/2};
          }else{
            if(!r.width&&!r.height)return;
            pos[key]={x:r.left+r.width/2,y:r.top+r.height/2};
          }
          keys.push(key);
        });
        var center=null;
        if(world){center=inv?{x:900,y:620}:null}
        else{var layer=document.getElementById("mapLayer");try{var m=(layer||svg).getScreenCTM();if(m){var pt=new DOMPoint(900,620).matrixTransform(m);center={x:pt.x,y:pt.y}}}catch (e) { __sxErrLog("04-metrics-engine:554", e); }}
        if(!center){var sx=0,sy=0,n=0;keys.forEach(function(k){if(k.indexOf("cat-")===0){sx+=pos[k].x;sy+=pos[k].y;n++}});if(n)center={x:sx/n,y:sy/n}}
        return{pos:pos,keys:keys,center:center};
      }
    };
    function metricWorldFrame(){return MetricGeometry.inverseFrame()}
    function metricWorldBox(inv,rect){return MetricGeometry.worldBox(inv,rect)}
    function metricWorldPoint(inv,rect){return MetricGeometry.worldPoint(inv,rect)}
    // Visible tap surface of a direction control: the world box of
    // its .direction-tag-bg child, or null when the control has no
    // tag element or the box has zero width or height.
    function metricTagWorldBox(inv,el){return MetricGeometry.tagWorldBox(inv,el)}
    // One measurement run over the direction controls (z90Selector):
    // each surviving control's tag world box, its topic id (the
    // data-id attribute cloudOfEl reads) and its branch (cloudOfEl).
    // The world frame is captured once for the whole run.
    function metricDirectionItems(){return MetricGeometry.directionItems()}

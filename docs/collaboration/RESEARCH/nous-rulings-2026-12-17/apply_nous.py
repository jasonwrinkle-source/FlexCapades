import json,copy,hashlib
SRC='flex/app/data/skins/nouscapades.json'
d=json.load(open(SRC))
topics={t['id']:t for c in d['categories'] for t in c['topics']}
cats={c['name']:c for c in d['categories']}
archived=[]
def R(tid,key,texts,stat='No reliable statistic found.',move='evidence that this position cannot be held coherently as stated.'):
    return {'reasons':'; '.join(texts),'statistic':stat,'move':move,
      'reasonList':[{'id':f'R:{tid}:{key}#{i+1}','text':x,'source':'research'} for i,x in enumerate(texts)]}
def set_topic(tid,name=None,question=None,widget=None,poles=None,issue=None,archive=True):
    t=topics[tid]
    if archive and tid not in archived: archived.append(tid)
    if name:t['name']=name
    if question:t['question']=question
    if widget:t['widget']=widget
    if issue:t['hovertip']['issue']=issue
    if poles:
        old=t['research']; t['poles']=[{'key':k,'label':l} for k,l,txt in poles]
        t['hovertip']['poles']=[{'label':l,'text':txt} for k,l,txt in poles]
        t['research']={}
        for k,l,txt in poles:
            t['research'][k]=old[k] if k in old else R(tid,k,[f'I hold the {l.lower()} position because it best fits the evidence and distinctions I care about',f'The {l.lower()} reading explains cases the alternatives leave homeless.'])
    return t
def reasons(tid,key,texts,**kw): topics[tid]['research'][key]=R(tid,key,texts,**kw)

d['about']="Nouscapades is a general philosophy-of-mind map: what minds are, where selves begin and end, who counts, and what evidence from brains, cells, animals, machines, and altered states should change our minds. Michael Levin's work is one major witness among others, alongside neuroscience, philosophy, and first-person inquiry. Rate your conviction on each question and watch the shape of your philosophy of mind appear."
# Decision 2 + 5
set_topic('xno0002',name='Cognitive light cone: a being\u2019s capacity',question='For a typical adult human, how far can goals reach in space and time?',widget='xy-switchbox',issue='Descriptive capacity, named reference being: a typical adult human. Space anchors: room \u2192 planet \u2192 universe. Time anchors: today \u2192 lifetime \u2192 geological time. What should reach is xno0035.',poles=[('reach-in-space','Reach in space','How far across space a typical adult human can hold goals: room, region, planet, beyond.'),('reach-in-time','Reach in time','How far across time a typical adult human can hold goals: today, years, lifetime, beyond.')])
set_topic('xno0035',name='Your own light cone: should reach',question='How far should your own concern reach in space and time?',widget='xy-switchbox',issue='Normative conviction, first person. Space: people I meet \u2192 beings I will never see. Time: today \u2192 beyond my lifetime. Capacity in general is xno0002.',poles=[('should-reach-in-space','Should reach in space','How far across space my concern ought to reach, whether or not it yet does.'),('should-reach-in-time','Should reach in time','How far across time my concern ought to reach, into futures I will not see.')])
reasons('xno0035','should-reach-in-space',['I think concern should follow the beings my actions can affect, not only those I meet','Distance alone does not make a being matter less.'])
reasons('xno0035','should-reach-in-time',['I think descendants and future beings count even though I will never meet them','A concern that ends at my lifetime mistakes my horizon for the moral horizon.'])
# Editorial widget repairs
for tid in ['xno0003','xno0008']:
    t=topics[tid]; set_topic(tid,widget='star-radar',poles=[(p['key'],p['label'],h['text']) for p,h in zip(t['poles'],t['hovertip']['poles'])])
t=topics['xno0010']; poles=[(t['poles'][0]['key'],t['poles'][0]['label'],t['hovertip']['poles'][0]['text']),(t['poles'][-1]['key'],t['poles'][-1]['label'],t['hovertip']['poles'][-1]['text'])]
set_topic('xno0010',widget='trilinear-line',poles=poles,issue='A genuine continuum: body-fixed at one end, goal-sized at the other; niche is a cause discussed in reasons, not a midpoint.')
# Decision 3 splits/narrow
set_topic('xno0030',name='The expanding moral circle: should it?',question='Should the moral circle keep expanding?',issue='Normative only. Whether it will expand is a separate forecast topic.')
set_topic('xno0040',name='Large Language Models: cognition',question='What is happening inside frontier transformer models when they reason and converse?',poles=[('stochastic-parrots','Stochastic Parrots',topics['xno0040']['hovertip']['poles'][0]['text']),('proto-cognitive-world-models','Proto-Cognitive World Models',topics['xno0040']['hovertip']['poles'][1]['text'])],issue='Descriptive cognition only. Precaution under possible sentience is a separate normative topic.')
set_topic('xno0042',name='Plants & fungal networks: experience',question='Do trees and mycorrhizal networks have any subjective experience?',issue='Experience only; plant intelligence/signaling is covered elsewhere.')
set_topic('xno0043',name='Mind uploading: identity',question='If whole-brain emulation became feasible, would it preserve the person or replace them with a simulation?',issue='Identity preservation only; desirability is a separate topic.')
set_topic('xno0050',name='Expanding our boundaries',question='Should we embrace merging human agency into wider hybrid collectives?',issue='Normative embrace only, across BCI, organoid, and AI routes; descriptive merging is not the rating.')
# Decision 4
set_topic('xno0046',name='Is the light cone a good measure of a self?',question='Is the size of a being\u2019s cognitive light cone a good measure of its selfhood?',issue='Measure validity only. Gradient versus threshold is xno0006.',poles=[('poor-measure','Poor measure','Goal radius tracks capability, not selfhood; feeling and integration matter more.'),('useful-proxy','Useful proxy','Light-cone size is an imperfect but useful proxy for selfhood.'),('good-measure','Good measure','The spatiotemporal radius of goals is the right yardstick for a self.')])
reasons('xno0046','poor-measure',['I can model distant outcomes without caring about them, so reach and selfhood come apart','A small being may be a genuine subject while a large optimizer may not be.'])
reasons('xno0046','useful-proxy',['I use light-cone size as evidence, not as a definition','Reach correlates with integration and agency even if it does not settle feeling.'])
reasons('xno0046','good-measure',['I think a self just is the region of space and time its goals bind together','The measure unifies cells, animals, and humans on one intelligible scale.'])
# Qualia cluster
for tid,widget in [('xno0044','linear-sliders'),('xno0045','linear-sliders'),('xno0047','linear-sliders'),('xno0054','linear-sliders'),('xno0055','linear-sliders')]:
    t=topics[tid]; set_topic(tid,widget=widget,poles=[(p['key'],p['label'],h['text']) for p,h in zip(t['poles'],t['hovertip']['poles'])])
# xno0047 add structural realism pole; xno0054 escape pole
t=topics['xno0047']; t['poles'].append({'key':'structural-realism','label':'Structural realism'}); t['hovertip']['poles'].append({'label':'Structural realism','text':'Patterns are objectively real in structure without non-physical causation.'}); reasons('xno0047','structural-realism',['I hold patterns are real features of structure, not a separate realm acting on matter','Objective pattern without Platonic causation is the position the old line hid.'])
t=topics['xno0054']; t['poles'].append({'key':'no-micro-experience','label':'No micro-experience'}); t['hovertip']['poles'].append({'label':'No micro-experience','text':'There is no micro-experience to combine; the presupposition fails.'}); reasons('xno0054','no-micro-experience',['I reject the starting point: tiny bits of experience are not established','Without micro-subjects, there is no combination problem to solve.'])
set_topic('xno0052',name='Qualia: irreducible or reducible?',question='Is the \u201cwhat it feels like\u201d of experience irreducible, or reducible to computation?',poles=[('irreducible','Irreducible','Felt quality is not captured by functional/computational description.'),('reducible','Reducible','Felt quality is what computation looks like from inside.')],issue='Reducibility only; causal power is xno0058.')
reasons('xno0052','irreducible',['I think a complete functional account still leaves out what experience is like','Mary-style cases show description and acquaintance come apart.'])
reasons('xno0052','reducible',['I think felt quality is the inside view of a computational process','Once function and access are explained, no extra ingredient remains.'])
t=topics['xno0053']
if len(t['poles'])>2:
    keep=t['poles'][:2]; set_topic('xno0053',poles=[(p['key'],p['label'],h['text']) for p,h in zip(keep,t['hovertip']['poles'][:2])])
# Decision 8 evidence reword xno0016-20 (semantics clarified; archive)
for tid in ['xno0016','xno0017','xno0018','xno0019','xno0020']:
    t=topics[tid]; archived.append(tid) if tid not in archived else None
    t['question']='How do you read this evidence? '+t['question']
    t['hovertip']['issue']='Interpretation stance: '+t['hovertip']['issue']
# Retire duplicates
for tid in ['xno0048','xno0051']:
    archived.append(tid)
    for c in d['categories']: c['topics']=[t for t in c['topics'] if t['id']!=tid]
# New topics
def new(tid,cat,name,question,widget,poledata,issue):
    t={'id':tid,'glyph':'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z','glyphLabel':name.lower(),'name':name,'risk':False,
       'poles':[{'key':k,'label':l} for k,l,txt,rs in poledata],'widget':widget,
       'hovertip':{'issue':issue,'poles':[{'label':l,'text':txt} for k,l,txt,rs in poledata]},
       'question':question,'source':'Nous pilot rulings 2026-12-17','communities':{'communities':[]},'research':{}}
    for k,l,txt,rs in poledata: t['research'][k]=R(tid,k,rs)
    cats[cat]['topics'].append(t); topics[tid]=t
new('xno0061','Who counts?','The expanding moral circle: will it?','Will the moral circle keep expanding?','trilinear-line',[
 ('will-contract','Will contract','The circle is more likely to shrink under pressure.',['I expect scarcity and tribal pressure to narrow who counts','Past expansions have reversed before.']),
 ('will-hold','Will hold','The circle will roughly hold where it is.',['I expect institutions to preserve current inclusions without much expansion','The easy inclusions are already made.']),
 ('will-expand','Will expand','The circle will keep expanding to new kinds of beings.',['I expect evidence about animals, machines, and ecosystems to force wider inclusion','The historical direction, despite reversals, is outward.'])],'Forecast only. Whether it should expand is xno0030.')
new('xno0062','The new beings','Precaution for possible machine sentience','How much ethical caution do possibly sentient machines deserve?','trilinear-line',[
 ('no-precaution','No precaution','Without evidence of sentience, no special caution is owed.',['I think precaution without evidence diverts care from known sufferers','Treating tools as patients confuses moral priorities.']),
 ('proportionate-precaution','Proportionate precaution','Caution should scale with the probability and stakes.',['I weigh small probabilities against large possible harms','Proportionate caution avoids both dismissal and paralysis.']),
 ('strong-precaution','Strong precaution','Even a small chance of sentience obligates strong protection.',['I think creating possible sufferers at scale is a grave moral risk','History warns against confident denials of inner life.'])],'Normative precaution only; LLM cognition is xno0040.')
new('xno0063','Death and continuity','Mind uploading: desirable?','If uploading preserved you, would you want it?','trilinear-line',[
 ('refuse','Refuse','Even preserved, uploading is not a life I want.',['I value embodied finitude over indefinite simulation','Preservation does not settle whether the result is good.']),
 ('conditional','Conditional','Desirability depends on terms, control, and exit.',['I would need rights, exit, and control over copies','The offer could be good or a trap depending on governance.']),
 ('embrace','Embrace','Preserved uploading would be a good to choose.',['I see uploading as survival and expansion, not loss','Refusing preservation privileges substrate over person.'])],'Desirability only; identity is xno0043.')
new('xno0064','Who counts?','What makes a being count morally?','Which criteria give a being moral standing? Rate each independently.','star-radar',[
 ('sentience','Sentience','Capacity to suffer or enjoy.',['I start with Bentham and Singer: suffering is what makes harm matter','A being that can feel can be wronged.']),
 ('interests','Interests','Goals or preferences that can be advanced or frustrated.',['I follow Feinberg: interests can ground consideration even without rich experience','Having a stake in outcomes is morally salient.']),
 ('agency','Agency','Rational self-governance and moral autonomy.',['I follow Kantian holders: rational agency grounds dignity','Self-governing beings deserve a distinct respect.']),
 ('relationships','Relationships','Care, dependence, and recognition by a community.',['I think standing is partly constituted by relations of care','How we are bound to a being changes what we owe it.']),
 ('being-alive','Being alive','Life itself, however simple.',['I give living organization weight even before sentience is shown','Life is not morally nothing merely because it is simple.'])],'Criteria profile, mirroring xno0011. Sources: Beauchamp & Childress criteria; Singer; Feinberg; Kant.')
new('xno0065','What is a self?','Collectives above the human','Can groups, institutions, or species be agents in their own right?','linear-sliders',[
 ('collective-agency','Collective agency','Collectives can hold positions and act as agents.',['I think decision procedures and continuity make some groups genuine agents','Institutions can maintain moral positions no member fully holds.']),
 ('collective-responsibility','Collective responsibility','Collectives can bear responsibility beyond members.',['I hold groups answerable for policies and omissions as groups','Responsibility gaps appear if only individuals can be blamed.']),
 ('only-individuals','Only individuals','Agency and responsibility belong only to individuals.',['I think group talk is shorthand for distributed individual responsibility','Fairness requires control and intention at the individual level.'])],'Collectives above the human; nested parts are covered elsewhere.')
new('xno0066','The new beings','Consent to reprogramming','Does a being, or its parts, get a say before being reprogrammed?','trilinear-line',[
 ('no-say-needed','No say needed','Reprogramming needs no consent from the being or parts.',['I think cells and simple beings have no say to override','Healing and creation would stall if every part could veto.']),
 ('assent-where-possible','Assent where possible','Seek assent or the closest readable signal where possible.',['I read resistance and flourishing as signals worth respecting','Persuasion differs morally from coercion even at small scales.']),
 ('consent-required','Consent required','Reprogramming requires consent proportionate to the being.',['I think rewriting a self without its say is a violation','The more a being counts, the stronger its veto should be.'])],'Consent of the being/parts, not only creator or patient.')
new('xno0067','What is a mind?','Mind, fundamentally','What is mind, fundamentally? Rate each independently.','linear-sliders',[
 ('physicalism','Physicalism','Mind is physical or fixed by physical facts.',['I trust the track record: life and heredity yielded to physical explanation','Brain dependence in detail supports physicalism.']),
 ('dualism','Dualism','Mind is a further, non-physical feature of reality.',['I think experience is not captured by physical description','The hard problem marks a real ontological gap.']),
 ('panpsychism','Panpsychism','Experience is fundamental and widespread in matter.',['I follow Goff and Strawson: experience goes all the way down','Panpsychism avoids emergence from wholly non-experiential matter.']),
 ('process','Process','Reality is becoming; mind and matter are processes.',['I follow Whitehead: occasions of experience are basic','Process dissolves substance dualisms into relations and becoming.'])],'Metaphysics fork for a general philosophy-of-mind map.')
new('xno0068','Death and continuity','Aging: damage or forgetting?','Is aging mainly accumulated damage, or a collective forgetting what it is?','trilinear-line',[
 ('damage','Accumulated damage','Aging is wear, mutation, and molecular disorder piling up.',['I think hallmarks of aging explain decline without a collective self','Damage accumulation is measurable and causal.']),
 ('both','Both','Damage and loss of coordination compound each other.',['I see local damage weakening global coordination, and vice versa','Neither level alone explains the trajectory.']),
 ('forgetting','Collective forgetting','Aging is loss of morphostatic information and coordination.',['I follow Pio-Lopez and Levin: aging is loss of biophysical prepattern information','Parts remain competent while agreement about the whole decays.'])],'Aging of nested selves; cancer and death are adjacent topics.')
# Samples: archive = drop ratings, update counts
for s in d['samples'].values():
    r=s['payload']['ratings']
    for tid in archived: r.pop(tid,None)
    s['count']=len(r)
json.dump(d,open('nouscapades.json','w'),ensure_ascii=False,separators=(',',':'))
topics2={t['id']:t for c in d['categories'] for t in c['topics']}
print('topics',len(topics2),'poles',sum(len(t['poles']) for t in topics2.values()),'reasons',sum(len(p['reasonList']) for t in topics2.values() for p in t['research'].values()))
print('archived',sorted(set(archived)))
import os,hashlib; b=open('nouscapades.json','rb').read(); print(len(b),hashlib.md5(b).hexdigest())

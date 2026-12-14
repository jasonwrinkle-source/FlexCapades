# praxi · candidate reasons

[All skins](../README.md) · [Evidence and identifiers](../praxi.json)

Experimental wording. H marks an inferred motivation, D a source-labeled paraphrase, C a citation retained from an earlier pass. All are for review only. Empty positions have no proposed addition.

## Levins' Grand Model Trilemma · xpr0001

### Generality · generality

- H · I want to know which part of an argument I could take with me if the setting changed completely. (CWDEEP1)

### Realism · realism

- H · I want the people who know the setting to recognize enough of it to tell me where my account fails. (CWDEEP2)

### Precision · precision

- H · A broad explanation is little comfort to me when the actual decision depends on which side of a narrow threshold the result falls. (CWDEEP3)

## Predictability · xpr0002

### Deterministic · deterministic

- H · I want to know what variation a fixed rule can produce before I add a source of chance to explain the rest. (CWDEEP1)

### Laws with noise · laws-with-noise

- H · I like separating a recurring pattern I can plan around from the variation I need a margin for. (CWDEEP2)

### Stochastic · stochastic

- H · In some problems the distribution across repeated cases is the object I want to understand. A single path would answer the wrong question. (CWDEEP3)

## Models · xpr0003

### Continuous · continuous

- H · I prefer a continuous description when I need to know how a small shift at one boundary affects the whole field. (CWDEEP1)

### Hybrid models · hybrid-models

- H · I want to preserve the times when a rule changes abruptly without having to represent every quiet interval as a succession of events. (CWDEEP2)

### Discrete · discrete

- H · I want to know who was still waiting when a service closed. An average flow cannot tell me that. (CWDEEP3)

## Modeling philosophy · xpr0004

### Deductive First Principles · deductive-first-principles

- H · I like finding out what a theory rules out before I am tempted to explain a pattern in the data. (CWDEEP1)

### Physics-Informed Hybrid · physics-informed-hybrid

- H · I want the model to spend its limited observations learning what we do not already know from physical constraints. (CWDEEP2)

### Inductive Data-Driven Surrogates · inductive-data-driven-surrogates

- H · I want a flexible baseline that can expose a relationship my preferred theory never suggested testing. (CWDEEP3)

## Linearity · xpr0005

### Linear Approximations · linear-approximations

- H · I value being able to explain the contribution of several small changes using the same set of coefficients. (CWDEEP1)

### Linearize, then check · linearize-then-check

- H · I like finding where a local approximation first fails because the failure tells me which interaction to examine. (CWDEEP2)

### Nonlinear Reality · nonlinear-reality

- H · I need to know whether returning an input to its previous value will also restore the earlier state. (CWDEEP3)

## Breiman's Two Cultures: Generative Models vs. Algorithmic Prediction · xpr0028

### Generative Stochastic Data Models · generative-stochastic-models

- H · I want to simulate observations that would surprise me if my account of the data were correct. (CWDEEP1)

### Hybrid Interpretable Predictive Craft · hybrid-interpretable-predictive

- H · I like having an interpretable model and a flexible competitor so I can see where the simpler account gives up useful accuracy. (CWDEEP2)

### Algorithmic Black-Box Prediction First · algorithmic-blackbox-prediction

- H · I want a hard test against unseen cases before I reward a model for explaining its own behavior convincingly. (CWDEEP3)

## Purpose of Modeling Compass · xpr0029

### Accurate Out-of-Sample Forecast · out-of-sample-forecast

- H · I care about the forecast that would actually have been available on the day a decision was due. (CWDEEP1)

### Mechanistic Insight & Explanation · mechanistic-insight-explanation

- H · I want to know which relationship would survive a change of policy before I extrapolate an old trend. (CWDEEP2)

### Optimal Decision & Control · optimal-decision-control

- H · I care more about how often a model recommends the wrong action than how closely it reproduces every observation. (CWDEEP3)

### Stress-Testing & Scenario Exploration · stress-testing-scenarios

- H · I want a scenario that exposes a shared vulnerability even when nobody can agree how likely that scenario is. (CWDEEP4)

## Asymptotics & Scaling Laws vs. Exact Numerical Precision · xpr0030

### Back-of-the-Envelope & Matched Asymptotics · back-of-envelope-asymptotics

- H · A rough estimate gives me an independent check on the units and magnitude of a result that took days to compute. (CWDEEP1)

### Asymptotics Validated Numerically · asymptotics-validated-numerically

- H · I want to know at what size the limiting approximation starts to give useful answers for the cases I face. (CWDEEP2)

### Exact Full-Scale Numerical Solution · exact-full-scale-numerical

- H · A term that vanishes in the limit can still decide which option wins at the scale I can afford to build. (CWDEEP3)

## Deterministic Chaos vs. Stochastic Modeling · xpr0031

### Low-Dim Deterministic Attractors · low-dim-deterministic-attractors

- H · I look for structure that could make a seemingly noisy series predictable for a short time even if long forecasts fail. (CWDEEP1)

### Stochastic Perturbations on Dynamical Skeletons · stochastic-perturbations-on-skeleton

- H · I want to separate sensitivity to where a trajectory began from the effects of new disturbances along the way. (CWDEEP2)

### Fundamentally Stochastic Processes · fundamentally-stochastic-processes

- H · I would rather describe stable frequencies across many trials than assign a precise initial condition I have no way to observe. (CWDEEP3)

## Mean-Field & Continuum Equations vs. Network & Agent Complexity · xpr0032

### Analytic Mean-Field & PDE Limits · analytic-mean-field-pdes

- H · I want an aggregate baseline so I can tell whether the cost of collecting a detailed network is justified. (CWDEEP1)

### Degree-Heterogeneous Network Theory · degree-heterogeneous-network-theory

- H · I want to preserve the influence of unusually connected members without pretending I know every link. (CWDEEP2)

### Detailed Heterogeneous Agent Models · detailed-heterogeneous-agents

- H · I worry that two networks with similar averages could give very different outcomes to people on opposite sides of a bottleneck. (CWDEEP3)

## Information Theory & MDL as Universal Organizing Principle · xpr0033

### Minimum Description Length & Entropy as Modeling North Star · mdl-entropy-north-star

- H · I like having to count the cost of describing the model itself before celebrating how neatly it fits the observations. (CWDEEP1)
- H · I want an exception list to count against an explanation even when the author calls each exception a special case. (CWDEEP2)
- H · I value a standard that can compare two quite different representations by what each still leaves unexplained. (CWDEEP3)

## Sparsity & Compressed Sensing Worldview · xpr0034

### Belief in Underlying Low-Dimensional Sparsity · underlying-low-dim-sparsity

- H · I find it revealing when measurements that look unrelated can be reconstructed from the same few components. (CWDEEP1)
- H · I want an assumption I can challenge by looking at how much structure remains after the dominant components are removed. (CWDEEP2)

## High-Dimensional Signal Processing: Wavelets & Harmonic Dictionaries vs. Learned Representations · xpr0035

### Analytic Wavelets, Frames & Scattering · analytic-wavelets-scattering

- H · I like being able to point to the scale and location of a brief change instead of only knowing that a signal changed somewhere. (CWDEEP1)

### Physics-Structured Learned Dictionaries · physics-structured-dictionaries

- H · I want a representation that respects the way the instrument collects data while learning the features the instrument cannot specify. (CWDEEP2)

### End-to-End Deep Learned Representations · end-to-end-deep-representations

- H · I want to discover patterns shared across many examples that I would never have thought to include in a fixed dictionary. (CWDEEP3)

## The Computational Architecture Quartet · xpr0006

### Grid & Mesh PDE Solvers · grid-mesh-pde-solvers

- H · I value a spatial representation that lets me check a local balance before interpreting the global output. (CWDEEP1)

### Particle & Monte Carlo Methods · particle-monte-carlo-methods

- H · I like being able to obtain an early estimate and then decide whether another set of samples would change the decision. (CWDEEP2)

### Discrete Networks & Agent Simulators · discrete-networks-agent-simulators

- H · I want a record of individual transitions when the timing of handoffs is part of the question. (CWDEEP3)

### Neural Operators & AI Surrogates · neural-operators-ai-surrogates

- H · I am drawn to a method whose initial expense can be shared across a large family of related forecasts. (CWDEEP4)

## Solution method · xpr0007

### Analytic · analytic

- H · I like being able to see which parameters disappear from the answer without having to vary them one at a time. (CWDEEP1)

### Analytic where possible · analytic-where-possible

- H · I prefer reducing the problem far enough on paper that I know what numerical error to look for in the remaining part. (CWDEEP2)

### Numerical · numerical

- H · I need a solution I can rerun with a revised boundary when a collaborator corrects a measurement. (CWDEEP3)

## Approach · xpr0008

### Simulation · simulation

- H · A working simulation can expose conventions that two people thought they agreed on when they read the same equation. (CWDEEP1)

### Each arbitrates the other · each-arbitrates-the-other

- H · I like letting a calculation tell me where to look for a proof and then using the proof to identify which runs deserve suspicion. (CWDEEP2)

### Theory · theory

- H · I want to distinguish a genuine transition from a numerical artifact before I give a pattern a physical name. (CWDEEP3)

## Optimization · xpr0009

### Exact · exact

- H · I need a defensible answer when someone who lost out can reasonably ask whether a better feasible allocation existed. (CWDEEP1)

### Heuristic, verified · heuristic-verified

- H · I am comfortable with a candidate solution if I can also report a bound on how much room for improvement remains. (CWDEEP2)

### Heuristic · heuristic

- H · I prefer a useful plan before a deadline to a certified answer that arrives after the choices have closed. (CWDEEP3)

## Convex Guarantees vs. Non-Convex Empirical Power · xpr0036

### Formulate Convex Problems First · formulate-convex-only

- H · I like being able to inspect which constraints carry the highest cost of tightening the solution. (CWDEEP1)

### Convex Relaxations + Local Refinement · convex-relaxations-local-refinement

- H · I find a relaxation useful even when it cannot give a feasible answer because it tells me when further search cannot be worth much. (CWDEEP2)

### Embrace Non-Convex Landscape & SGD · embrace-nonconvex-sgd

- H · I would keep an awkward feature of the real problem when removing it would make the mathematical optimum impossible to use. (CWDEEP3)

## Solving Ill-Posed Inverse Problems · xpr0037

### Classical Variational Regularization (Tikhonov/TV) · variational-tikhonov-tv

- H · I want to be able to tell a collaborator exactly which kind of roughness I have discouraged in the reconstruction. (CWDEEP1)

### Full Bayesian Inverse Posterior · bayesian-inverse-posterior

- H · I care whether several very different underlying states could plausibly have produced the same observation. (CWDEEP2)

### Learned Plug-and-Play & Diffusion Priors · learned-plug-and-play-diffusion

- H · I want to see what structure a collection of earlier examples can supply where the measurement itself is ambiguous. (CWDEEP3)

## Classical Optimal Control & MPC vs. Reinforcement Learning · xpr0038

### Model-Based Optimal Control & Lyapunov Safety · model-based-optimal-control

- H · I want to explain which future constraint made a controller choose an apparently cautious action now. (CWDEEP1)

### Learning-Augmented MPC · learning-augmented-mpc

- H · I like preserving explicit constraints while learning the part of the dynamics our equations repeatedly miss. (CWDEEP2)

### Model-Free Deep Reinforcement Learning · model-free-deep-rl

- H · I am interested in learning from experience when specifying every intermediate state correctly would be harder than judging the final outcome. (CWDEEP3)

## Worst-Case Minimax Robustness vs. Average-Case Expected Utility · xpr0039

### Optimize Average Expected Performance · optimize-average-expected

- H · I care about the accumulated cost of thousands of ordinary decisions when no individual error is especially consequential. (CWDEEP1)

### Distributionally Robust Optimization (DRO) · distributionally-robust-dro

- H · I want a plan that still works when the mix of cases changes moderately from the sample I used to choose it. (CWDEEP2)

### Strict Minimax Worst-Case Guarantees · strict-minimax-worst-case

- H · I would accept a worse typical result when one plausible failure would end the entire project. (CWDEEP3)

## Optimal Transport & Geometric Data Analysis · xpr0040

### Optimal Transport & Wasserstein Geometry · optimal-transport-wasserstein

- H · I want to distinguish moving a distribution a short distance from scattering its mass across the whole space. (CWDEEP1)

### Topological Data Analysis (Persistent Homology) · topological-data-analysis

- H · I care about whether two regions remain connected as the scale changes more than I care about their exact coordinates. (CWDEEP2)

## Exact Discrete Optimization (MIP/Branch-and-Bound) vs. Metaheuristics · xpr0041

### Exact MIP & Certified Optimality Gaps · exact-mip-optimality-gaps

- H · I want an auditable record of why a proposed improvement was ruled out. (CWDEEP1)

### Matheuristics (Exact Core + Heuristic Search) · matheuristics-hybrid

- H · I want a fast candidate to establish a useful target for the exact search while there is still time to improve it. (CWDEEP2)

### Fast Metaheuristics (Simulated Annealing / Genetic / Local Search) · fast-metaheuristics

- H · If the problem changes every few minutes, I care about how quickly I can repair yesterday’s plan. (CWDEEP3)

## Queueing Theory & Stochastic Networks vs. Fluid & Diffusion Limits · xpr0042

### Exact Discrete Stochastic Queueing · exact-discrete-queueing

- H · A single customer can change who is served next in a small queue. I do not want to average away that event. (CWDEEP1)

### Heavy-Traffic Diffusion & Fluid Limits · heavy-traffic-fluid-diffusion

- H · I like seeing which bottleneck controls delay as the system approaches full load. (CWDEEP2)

### Discrete-Event Simulation First · discrete-event-simulation-first

- H · I need to represent a schedule with breaks and exceptions that change throughout the day. (CWDEEP3)

## Multi-Objective Pareto Frontiers vs. Scalarized Utility Functions · xpr0043

### Explicit Scalar Cost / Utility Function · explicit-scalar-utility

- H · I want the people choosing a plan to state their exchange rates between objectives before they see which proposal wins. (CWDEEP1)

### Constrained Primary + Guardrail Objectives · constrained-primary-guardrails

- H · I prefer a clear minimum service requirement when the public would reject any amount of savings bought by falling below it. (CWDEEP2)

### Full Multi-Objective Pareto Exploration · full-pareto-exploration

- H · I want to show where a small sacrifice on one objective buys an unusually large gain on another. (CWDEEP3)

## The Applied Domain Star · xpr0010

### Physical Continua & Geophysical Fluids · physical-continua-geophysical-fluids

- H · I like watching the same conservation law explain motion at very different scales. (CWDEEP1)

### Biological, Ecological & Epidemic Dynamics · biological-ecological-epidemic-dynamics

- H · I want to understand how a local interaction can change an entire population. (CWDEEP2)

### Economic, Financial & Game Theoretic Flows · economic-financial-game-theoretic-flows

- H · I enjoy puzzles where publishing the answer changes what people do. (CWDEEP3)

### Engineering, Control & Cybernetics · engineering-control-cybernetics

- H · I want to see my equations respond to a disturbance in real time. (CWDEEP4)

### Information, Tensors & Machine Intelligence · information-tensors-machine-intelligence

- H · I like finding structure in records nobody could inspect individually. (CWDEEP5)

## Purpose · xpr0011

### Pure · pure

- H · I want room to follow an anomaly after the sponsor loses interest. (CWDEEP1)

### Use-inspired · use-inspired

- H · I like having a concrete problem choose which abstractions deserve another year. (CWDEEP2)

### Applied · applied

- H · I want the people living with my approximation to tell me where it breaks. (CWDEEP3)

## Breadth · xpr0012

### Interdisciplinary · interdisciplinary

- H · I enjoy recognizing two fields solving the same problem under different names. (CWDEEP1)

### T-shaped · t-shaped

- H · I want one community that can catch me cutting corners when I borrow ideas. (CWDEEP2)

### Domain-Specific · domain-specific

- H · I value knowing which exceptions practitioners silently assume. (CWDEEP3)

## Rational Nash Equilibrium vs. Behavioral & Bounded-Rationality Modeling · xpr0044

### Exact Nash / Bayesian Equilibrium Analysis · exact-nash-bayesian-equilibrium

- H · I need a benchmark for asking how much a player could gain by deviating. (CWDEEP1)

### Evolutionary & Learning Dynamics · evolutionary-learning-dynamics

- H · I care which convention survives repeated encounters between strangers. (CWDEEP2)

### Behavioral Heuristics & Bounded Rationality · behavioral-bounded-rationality

- H · I want the cost of figuring out a move to count against its appeal. (CWDEEP3)

## Fixed Plant Dynamics vs. Strategic Adaptive Agents (Lucas Critique) · xpr0075

### Fixed Physical Dynamics & Feedback Stability · fixed-physical-dynamics-stability

- H · I need to separate mechanical lag from a change in operator behavior. (CWDEEP1)

### Adversarial & Distribution-Shift Robustness · adversarial-distribution-shift-robustness

- H · I want a safety margin even when I cannot say who will adapt first. (CWDEEP2)

### Strategic Incentive Compatibility (Beat Goodhart / Lucas) · strategic-incentive-compatibility

- H · I want to know whether telling the truth still pays once everyone learns the rule. (CWDEEP3)

## Mechanism Design & Social Choice Paradoxes · xpr0045

### Taking Impossibility Theorems (Arrow / Gibbard–Satterthwaite) & Incentive Compatibility Seriously · impossibility-incentive-compatibility

- H · I want voters to know which promise a voting rule gives up when preferences cycle. (CWDEEP1)
- H · I worry a clever reporting strategy will give insiders more influence than honest newcomers. (CWDEEP2)

## Time-Series Forecasting: Classical State-Space / ARIMA vs. Deep Sequence Models · xpr0046

### Interpretable ARIMA, ETS & State-Space · interpretable-arima-statespace

- H · I need to explain why one unusual month still affects next year's budget. (CWDEEP1)

### Hybrid Decomposition + Gradient Boosted Trees · hybrid-decomp-gbdt

- H · I want to hand the seasonal component to a local expert for correction. (CWDEEP2)

### Deep Transformers & Foundation Time-Series Models · deep-transformers-foundation-ts

- H · I want a new product with scant history to borrow patterns from older lines. (CWDEEP3)

## Spatial Statistics & Geostatistics: Kriging/GPs vs. SPDE Mesh Models · xpr0047

### Exact Gaussian Processes & Classical Kriging · exact-gp-kriging

- H · I need a joint uncertainty estimate for the difference between two nearby sites. (CWDEEP1)

### Sparse Local Approximations (Vecchia / NNGP) · sparse-vecchia-nngp

- H · I want to add new stations without rebuilding every distant relationship. (CWDEEP2)

### Stochastic PDE & INLA Meshes · spde-inla-meshes

- H · I need a coastline to shape which locations count as neighbors. (CWDEEP3)

## Quantitative Finance: No-Arbitrage Stochastic Calculus vs. Econophysics & Agent Markets · xpr0048

### No-Arbitrage Martingale Pricing (Black–Scholes / HJM) · no-arbitrage-martingale-pricing

- H · I want two ways of assembling the same payoff to give consistent valuations. (CWDEEP1)

### Rough Volatility & Regime-Aware Stochastic Finance · rough-volatility-regime-finance

- H · I care how a short burst of volatility carries into longer horizons. (CWDEEP2)

### Econophysics, Microstructure & Agent Markets · econophysics-microstructure-agents

- H · I want to see whether similar trading rules can create a crowd without common news. (CWDEEP3)

## Causal Inference Framework Allegiance · xpr0049

### Potential Outcomes (Neyman–Rubin) · potential-outcomes-rubin

- H · I want to specify whose alternative outcome the estimate represents. (CWDEEP1)

### Structural Causal Graphs (Pearl DAGs) · structural-causal-dags-pearl

- H · I want collaborators to spot a disputed causal arrow before we choose controls. (CWDEEP2)

### Dynamical & Structural Econometric Systems · dynamical-structural-econometrics

- H · I need to follow how an initial policy response feeds back into later choices. (CWDEEP3)

## Reduced-Form Identification vs. Structural Modeling · xpr0050

### Design-Based Reduced-Form Clarity · design-based-reduced-form

- H · I can defend a local comparison even when we disagree about the mechanism. (CWDEEP1)

### Sufficient-Statistics Bridge · sufficient-statistics-bridge

- H · I want to isolate the few behavioral responses that could reverse a policy ranking. (CWDEEP2)

### Full Structural Counterfactual Models · full-structural-counterfactuals

- H · I need to compare rules that have never operated side by side. (CWDEEP3)

## The Epistemic Uncertainty Quartet · xpr0013

### Aleatoric Uncertainty · aleatoric-uncertainty

- H · I need to budget for variation that persists even with perfect measurement. (CWDEEP1)

### Epistemic Parameter Uncertainty · epistemic-parameter-uncertainty

- H · I want to price the benefit of one more observation. (CWDEEP2)

### Structural Model Misspecification · structural-model-misspecification

- H · I worry every fitted version leaves out the same process. (CWDEEP3)

### Knightian Ambiguity / Extreme Regimes · knightian-ambiguity-extreme-regimes

- H · I need a plan for futures the historical sample never visited. (CWDEEP4)

## The Inverse Problem · xpr0014

### Forward Simulation · forward-simulation

- H · I like following a small change at the boundary all the way to its consequences. (CWDEEP1)

### Real-Time Data Assimilation · real-time-data-assimilation

- H · I want late observations to correct a trajectory while decisions are still open. (CWDEEP2)

### Inverse Problem & Parameter Identification · inverse-problem-parameter-identification

- H · I want to know which hidden properties could never be distinguished by our sensors. (CWDEEP3)

## Statistics · xpr0015

### Bayesian Updating · bayesian-updating

- H · I want today's uncertainty to carry into the next round of observations. (CWDEEP1)

### Pragmatic Pluralism · both-toolkits

- H · I want to see when prior beliefs and long-run calibration point in different directions. (CWDEEP2)

### Frequentist / Objective Likelihood · frequentist-objective-likelihood

- H · I need a common error budget for decisions made by successive teams. (CWDEEP3)

### Pure Likelihood · pure-likelihood

- H · I care how strongly these observations distinguish two specified accounts. (CWDEEP4)

## Data · xpr0016

### Big Data · big-data

- H · I need enough observations to study rare combinations without lumping them together. (CWDEEP1)

### Right-sized data · right-sized-data

- H · I want to stop collecting once selection bias dominates sampling noise. (CWDEEP2)

### Small Data · small-data

- H · I want to trace each surprising record back to how it was made. (CWDEEP3)

## Significance testing · xpr0027

### The standard (gatekeeper) · the-standard

- H · I need a decision convention agreed before either side sees the result. (CWDEEP1)

### Broken (abandon it) · broken

- H · I dislike seeing nearly identical findings assigned opposite headlines. (CWDEEP2)

### Useful but limited · limited

- H · I use a low p-value as a cue to investigate assumptions. (CWDEEP3)

### Tighten Threshold (p < 0.005) · tighten-threshold

- H · I worry a cheap initial claim can consume years of scarce follow-up time. (CWDEEP4)

### Switch to Bayes Factors & Posteriors · bayes-factors-posteriors

- H · I want room for evidence favoring a negligible effect. (CWDEEP5)

### Effect Sizes & Estimation Intervals · effect-sizes-estimation-intervals

- H · I need to see whether the interval spans both useful and trivial benefits. (CWDEEP6)

## Multiple Testing & Selective Inference Discipline · xpr0073

### Strict Family-Wise Error Control (FWER) · strict-fwer-control

- H · I want protection when a single false flag could derail a whole program. (CWDEEP1)

### False Discovery Rate & Selective Inference (FDR / Knockoffs) · fdr-and-selective-inference

- H · I can tolerate a few dead ends in a list destined for independent checks. (CWDEEP2)

### Hierarchical Bayesian Partial Pooling · hierarchical-bayesian-partial-pooling

- H · I worry the noisiest small groups will otherwise top every ranking. (CWDEEP3)

### Held-Out Validation & Predictive Error · held-out-validation-predictive-error

- H · I want the entire selection process tested on unseen cases. (CWDEEP4)

## Bayesian Prior Philosophy · xpr0051

### Objective / Reference Non-Informative Priors · objective-reference-priors

- H · I want a common starting point for analysts with conflicting stakes. (CWDEEP1)

### Weakly Informative Regularizing Priors · weakly-informative-regularizing

- H · I want to keep implausible extremes from dominating a sparse fit. (CWDEEP2)

### Elicited Subjective Domain Priors · elicited-subjective-domain-priors

- H · I want experienced observers to put numbers on surprises before seeing the sample. (CWDEEP3)

## Intractable Posteriors: MCMC vs. Variational/Laplace vs. Simulation-Based Inference · xpr0074

### Asymptotically Exact MCMC (HMC / NUTS) · asymptotically-exact-mcmc

- H · I want a reference fit for checking cheaper approximations. (CWDEEP1)

### Fast Variational & Laplace / INLA Approximations · variational-laplace-inla

- H · I need to rerun enough variants to see which assumptions drive the conclusion. (CWDEEP2)

### Likelihood-Free Simulation-Based Inference (ABC / Neural SBI) · likelihood-free-sbi-abc

- H · I can describe how observations arise more easily than I can write their density. (CWDEEP3)

## High-Dimensional Regime (p ≫ n): Non-Asymptotic vs. Classical Asymptotics · xpr0052

### Classical Fixed-p Large-n Asymptotics · classical-fixed-p-asymptotics

- H · I need a simple limit to check a complicated derivation in low dimensions. (CWDEEP1)

### Proportional High-Dim Limits (p/n → γ) · proportional-high-dim-limits

- H · I want the theory to reflect how new measurements arrive with each new case. (CWDEEP2)

### Strict Finite-Sample Non-Asymptotic Bounds · strict-finite-sample-bounds

- H · I need to see the constants before promising accuracy on a small sample. (CWDEEP3)

## Parametric Structure vs. Nonparametric & Distribution-Free Guarantees · xpr0053

### Structured Parametric Models · structured-parametric-models

- H · I want parameters that correspond to quantities a colleague can measure independently. (CWDEEP1)

### Semiparametric Targeted Efficiency · semiparametric-targeted-efficiency

- H · I want flexibility in nuisance relationships while keeping one interpretable target. (CWDEEP2)

### Distribution-Free & Conformal Guarantees · distribution-free-conformal

- H · I want coverage assessed without committing to a particular noise density. (CWDEEP3)

## Gaussian Thin-Tail Convenience vs. Heavy-Tail Extreme Risk · xpr0054

### CLT Gaussianity Is Sound Default · clt-gaussian-default

- H · I need a familiar baseline to show how much the extremes change our answer. (CWDEEP1)

### Robust Heavy-Tail Diagnostics · robust-heavy-tail-diagnostics

- H · I want to know whether one observation controls the entire estimate. (CWDEEP2)

### Extremistan Power-Law & EVT First · extremistan-power-law-evt

- H · I care about losses beyond the largest one in the record. (CWDEEP3)

## Design-Based vs. Model-Based Survey & Sampling Inference · xpr0055

### Strict Probability Sampling (Horvitz–Thompson) · strict-probability-sampling

- H · I want inclusion chances documented before we hear anyone's answers. (CWDEEP1)

### Model-Assisted Calibration & MRP · model-assisted-calibration-mrp

- H · I want local estimates to respect known population totals. (CWDEEP2)

### Superpopulation Model-Based Adjustment · superpopulation-model-based

- H · I need estimates for places where nobody returned a questionnaire. (CWDEEP3)

## The "Big Data Paradox": Sample Size vs. Data Quality · xpr0056

### Prioritizing Unbiased Small Probability Samples Over Massive Biased Big Data · unbiased-small-over-biased-big

- H · I worry a huge response count will hide the absence of people the platform never reaches. (CWDEEP1)
- H · I want an independent sample small enough to investigate nonresponse personally. (CWDEEP2)

## Missing Data & Censoring Philosophy · xpr0057

### Complete-Case Caution & Design Prevention · complete-case-design-prevention

- H · I would spend more on finding missing respondents while contact is still possible. (CWDEEP1)

### Multiple Imputation Under MAR · multiple-imputation-mar

- H · I want uncertainty about missing entries to survive into the final comparison. (CWDEEP2)

### Explicit MNAR Sensitivity & Tipping-Point Bounds · mnar-sensitivity-tipping-bounds

- H · I need to show how different the absent cases must be to reverse the finding. (CWDEEP3)

## Non-Stationarity & Structural Breaks vs. Stationary Ergodicity · xpr0058

### Transform to Stationary Ergodic Core · transform-stationary-core

- H · I want to keep decades of observations useful after removing a predictable calendar effect. (CWDEEP1)

### Online Changepoint & Regime-Switching · online-changepoint-regime-switching

- H · I want to distinguish an abrupt change in reporting from a slow shift in behavior. (CWDEEP2)

### Assume Perpetual Non-Stationary Drift · perpetual-nonstationary-drift

- H · I distrust the idea that yesterday's regime will ever come back intact. (CWDEEP3)

## Forecast Evaluation: Proper Scoring Rules vs. Point-Error Metrics · xpr0059

### Business-Aligned Point Errors (RMSE / MAE) · business-point-errors

- H · I want the score measured in units the people scheduling deliveries recognize. (CWDEEP1)

### Quantile & Interval Coverage Checks · quantile-interval-coverage

- H · I care whether misses cluster on the costly side of the forecast. (CWDEEP2)

### Strictly Proper Probabilistic Scoring (Log / CRPS) · strictly-proper-probabilistic-scoring

- H · I want forecasters to gain nothing from exaggerating their confidence. (CWDEEP3)

## Handling Model Misspecification ("All Models Are Wrong") · xpr0060

### Iterative Posterior Predictive Checking · iterative-posterior-predictive-checking

- H · I like turning the most surprising residual pattern into tomorrow's model check. (CWDEEP1)

### Sandwich & Misspecification-Robust Inference · sandwich-misspecification-robust

- H · I want to salvage an interpretable estimate when the variance model fails. (CWDEEP2)

### Model Averaging & Stacking Ensembles · model-averaging-stacking

- H · I want models that fail on different cases to share predictive work. (CWDEEP3)

## Statistical Data Visualization: Minimalist Integrity vs. Exploratory Interactivity · xpr0061

### Tufte–Cleveland Minimalist Static Precision · tufte-cleveland-minimalist

- H · I want readers comparing small differences to have a common visual baseline. (CWDEEP1)

### Layered Grammar of Graphics (Wilkinson/Wickham) · layered-grammar-of-graphics

- H · I like changing one encoding across a whole family of plots without redrawing them. (CWDEEP2)

### Interactive Exploratory Dashboards & Linked Views · interactive-exploratory-dashboards

- H · I want a dashboard I can explore with a keyboard or screen reader, so I can check the details I care about myself instead of asking someone else to describe every view. (CWPR1)
- H · I want a local expert to trace a suspicious aggregate down to its constituent cases. (CWDEEP3)

## Modeling values · xpr0017

### Pure Rigor (Analysis of PDEs) · pure-rigor-analysis-of-pdes

- H · I need to know the underlying problem has a unique answer before refining a solver. (CWDEEP1)

### Rigorous enough to trust · rigorous-enough-to-trust

- H · I want explicit error estimates where a decision could flip. (CWDEEP2)

### Pragmatic Engineering Utility · pragmatic-engineering-utility

- H · I care whether an operator can still act before the calculation finishes. (CWDEEP3)

## Values · xpr0018

### Elegance · elegance

- H · I like an argument whose symmetry makes a missing term obvious. (CWDEEP1)

### Elegant because effective · elegant-because-effective

- H · I find a simplification beautiful when it tells me which measurement we can skip. (CWDEEP2)

### Effectiveness · effectiveness

- H · I will maintain an awkward exception if it consistently saves the hardest cases. (CWDEEP3)

## Scope · xpr0019

### General · general

- H · I want a result other fields can reuse without adopting our notation or instruments. (CWDEEP1)

### General method, bespoke fit · general-method-bespoke-fit

- H · I like separating the reusable argument from the local boundary conditions. (CWDEEP2)

### Specific · specific

- H · I want a model whose exceptions a practitioner recognizes by name. (CWDEEP3)

## Model complexity · xpr0020

### Occam's Minimalist Toy Model · occam-s-minimalist-toy-model

- H · I want students to reproduce the surprising behavior with a few lines of algebra. (CWDEEP1)

### As complex as needed · as-complex-as-needed

- H · I add structure when the same discrepancy survives independent measurements. (CWDEEP2)

### Multi-Physics High-Fidelity Ensemble · multi-physics-high-fidelity-ensemble

- H · I worry the crucial failure occurs only when several processes interact. (CWDEEP3)

### Overparameterized Double Descent · overparameterized-double-descent

- H · I am curious why a model with room to memorize can still generalize. (CWDEEP4)

## Modeling goal · xpr0021

### Mechanistic Understanding · mechanistic-understanding

- H · I want an explanation that tells me what to perturb next. (CWDEEP1)

### Understanding through prediction · understanding-through-prediction

- H · I learn most when a prediction fails in a direction my theory ruled out. (CWDEEP2)

### Predictive Supremacy · predictive-supremacy

- H · I need an early warning even when several explanations remain tied. (CWDEEP3)

## Randomized Experiments vs. Observational Causal Identification · xpr0062

### No Causation Without Manipulation — RCT Gold Standard · rct-gold-standard

- H · I want allocation insulated from an expert's private prognosis. (CWDEEP1)

### Quasi-Experimental Design-Based Pluralism · quasi-experimental-pluralism

- H · I value a policy cutoff that lets us study an otherwise inaccessible comparison. (CWDEEP2)

### Observational Adjustment & Sensitivity Analysis · observational-adjustment-sensitivity

- H · I want to quantify how strong an overlooked difference would have to be. (CWDEEP3)

## Preregistration & Multiverse Analysis vs. Exploratory Data Analysis (EDA) · xpr0063

### Tukeyan Open Exploratory Craft · tukeyan-open-eda

- H · I want room to discover that the most interesting variable was recorded by accident. (CWDEEP1)

### Strict Split: Exploratory vs. Confirmatory · strict-exploratory-confirmatory-split

- H · I want the planned test judged while the confirming outcomes are still unknown, so a serious piece of work can enter the record even if the test fails to confirm what we suspected. (CWPR2)
- H · I want tomorrow's replication team to know which patterns surprised us. (CWDEEP2)

### Mandatory Preregistration & Multiverse Audits · mandatory-preregistration-multiverse

- H · I want readers to see the conclusions from reasonable analysis paths we abandoned. (CWDEEP3)

## Classical Factorial DoE vs. Adaptive Bayesian Optimization & Bandits · xpr0064

### Classical Orthogonal & Response-Surface DoE · classical-orthogonal-doe

- H · I want future analysts to separate interactions even if our favorite theory changes. (CWDEEP1)

### Batch-Sequential Hybrid Design · batch-sequential-hybrid

- H · I need a pause between batches for measurements that arrive late. (CWDEEP2)

### Online Bandits & Bayesian Optimization · online-bandits-bayes-opt

- H · I care about the experience of people involved while we are still learning. (CWDEEP3)

## Fixed-Horizon Clinical Trials vs. Adaptive Platform & Sequential Designs · xpr0065

### Classic Fixed-Sample Parallel RCT · classic-fixed-sample-rct

- H · I want every site to plan staffing around the same stable protocol. (CWDEEP1)

### Group-Sequential Alpha-Spending · group-sequential-alpha-spending

- H · I want a few defensible opportunities to stop an uninformative study. (CWDEEP2)

### Bayesian Adaptive Platform Trials (I-SPY / RECOVERY) · bayesian-adaptive-platform-trials

- H · I want a promising new comparison to enter without rebuilding the entire collaboration. (CWDEEP3)

## Anytime-Valid Inference (e-Values) vs. Classical Fixed-Horizon Testing · xpr0066

### Fixed-Horizon Classical Testing · fixed-horizon-classical-testing

- H · I can wait for a single answer and want to concentrate power there. (CWDEEP1)

### Pragmatic Sequential Corrections · pragmatic-sequential-corrections

- H · I want monitoring dates that match the committee's actual calendar. (CWDEEP2)

### Game-Theoretic e-Values & Safe Testing · game-theoretic-evalues

- H · I need evidence interpretable even when an outside event prompts an unexpected review. (CWDEEP3)

## Reproducibility, Data Hygiene & Computational Workflows · xpr0067

### End-to-End Scripted Reproducible Pipelines · end-to-end-scripted-pipelines

- H · I want the full analysis to run from scripts because when an old result comes back to my desk, I can see exactly which commands produced it instead of reconstructing my own work from memory. (CWPR3)
- H · I want to trace a changed figure back to the exact revision of a cleaning rule. (CWDEEP1)
- H · I want a replacement analyst to reproduce the result without inheriting my laptop. (CWDEEP2)

## Open Benchmark Competitions vs. Real-World Deployment Validation · xpr0068

### Standardized Benchmarks Drive Progress · standardized-benchmarks-drive-progress

- H · I need a common test that small teams can afford to repeat. (CWDEEP1)

### Rotating Blind & Real-World Audits · rotating-blind-real-world-audits

- H · I worry public test cases quietly become part of everyone's training set. (CWDEEP2)

### Live Deployment & Decision Outcomes First · live-deployment-outcomes-only

- H · I care whether staff override the recommendation when it matters most. (CWDEEP3)

## Habitat · xpr0022

### Industry, National Labs & Tech Giants · industry-national-labs-tech-giants

- H · I want access to long-lived instruments no single grant could support. (CWDEEP1)

### Between lab and campus · between-lab-and-campus

- H · I enjoy carrying a failure observed in production back into a seminar. (CWDEEP2)

### University Academia · university-academia

- H · I want students to challenge assumptions that have become routine in my field. (CWDEEP3)

## Social Working Style · xpr0023

### Collaboration · collaboration

- H · I notice hidden assumptions when a colleague tries to implement my sketch. (CWDEEP1)

### Solo stretches in a team · solo-stretches-in-a-team

- H · I need uninterrupted derivation time followed by someone actively looking for errors. (CWDEEP2)

### Solitude · solitude

- H · I want to follow an unfashionable idea without having to recruit anyone first. (CWDEEP3)

## Computational craft · xpr0024

### High-Performance Systems Craft · high-performance-systems-craft

- H · I enjoy finding the data movement that costs more than the arithmetic. (CWDEEP1)

### Prototype, then port · prototype-then-port

- H · I want a readable reference implementation to check the optimized version against. (CWDEEP2)

### Rapid High-Level Prototyping · rapid-high-level-prototyping

- H · I want to revise the model while the domain expert is still in the room. (CWDEEP3)

## Interdisciplinary role · xpr0025

### The Interdisciplinary Bridge · the-interdisciplinary-bridge

- H · I like catching a word that means different things to two collaborators. (CWDEEP1)

### Bridge from the core · bridge-from-the-core

- H · I want my own field to stay close enough to challenge the translation. (CWDEEP2)

### Methodological Core · methodological-core

- H · I prefer proving a reusable result that many project teams can draw on. (CWDEEP3)

## Outcome · xpr0026

### Impact · impact

- H · I want to see someone change a routine because of my analysis. (CWDEEP1)

### Publication · publication

- H · I want the reasoning to remain inspectable after the project team disperses. (CWDEEP2)

## Cognitive Working Style · xpr0069

### Clean Mathematical Idealization ↔ Messy Raw Data Wrangling · idealization-vs-raw-data-wrangling

- H · I like working with raw records because their gaps reveal who never entered the model. (CWDEEP1)

### Pen-and-Paper Analysis ↔ Interactive Computational Prototyping · pen-and-paper-vs-computational-prototyping

- H · I like switching to a small computational example when a derivation starts to feel inevitable. (CWDEEP2)

## Algorithmic Fairness, Accountability & "Weapons of Math Destruction" · xpr0070

### Purely Technical Accuracy Mandate · purely-technical-accuracy-mandate

- H · I want decision makers to own the value judgments behind the target they give me. (CWDEEP1)

### Transparent Fairness-Accuracy Trade-Offs · transparent-fairness-accuracy-tradeoffs

- H · I want affected groups to see whose errors would rise under each proposed compromise. (CWDEEP2)

### Ethical Impact & Refusal Duty First · ethical-impact-refusal-duty

- H · I cannot justify lending credibility to a use where people have no way to contest a mistake. (CWDEEP3)

## Communicating Deep Uncertainty to Decision-Makers · xpr0071

### Deliver Crisp Actionable Point Advice · crisp-actionable-point-advice

- H · I want to name the action that survives every scenario we considered. (CWDEEP1)

### Calibrated Probabilities + Plain Scenarios · calibrated-probs-plain-scenarios

- H · I want planners to recognize the early signs that would trigger a different choice. (CWDEEP2)

### Foreground Full Uncertainty & Ignorance · foreground-full-uncertainty-ignorance

- H · I worry a polished probability will conceal disagreement about which futures are even possible. (CWDEEP3)

## Applied Mathematical Aesthetic Profile · xpr0072

### Elegant Closed-Form Scaling · elegant-closed-form-scaling

- H · I love seeing a change of units collapse many curves onto one. (CWDEEP1)

### Sharp Minimax Optimality · sharp-minimax-optimality

- H · I like knowing that the remaining error is a limit of the information available. (CWDEEP2)

### Causal Identification Clarity · causal-identification-clarity

- H · I find it satisfying when a clever comparison makes a disputed assumption unnecessary. (CWDEEP3)

### Decisive Out-of-Sample Calibration · decisive-out-of-sample-calibration

- H · I enjoy seeing a forecast keep its promises on a new population. (CWDEEP4)

### Societal & Engineering Impact · societal-engineering-impact

- H · I find beauty in a small calculation that removes a daily burden for thousands of people. (CWDEEP5)

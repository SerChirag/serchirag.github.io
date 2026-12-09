---
layout: distill
title: "The Fault in Our Metrics: Revisiting Generative Model Evaluation with Chamfer Distance"
tab_title: "The Fault in Our Metrics"
description: "NeurIPS 2026, Evaluations & Datasets Track"
date: 2026-10-29
permalink: /chamfer/
# Citations: <d-cite key="..."></d-cite>, with keys from assets/bibliography/chamfer.bib (the paper's references.bib).
bibliography: chamfer.bib

hero_include: chamfer/hero.liquid
hero_tldr:
  - Existing evaluation metrics for image generation are either uninformative or unreliable.
  - We introduce a simple, principled replacement that is intuitive and fast.
hero_links:
  - label: Paper
    url: https://arxiv.org/pdf/2611.40442
    icon: "fas fa-file-pdf"
  - label: arXiv
    url: https://arxiv.org/abs/2611.40442
    icon: "ai ai-arxiv"
  - label: Poster
    url: /assets/pdf/chamfer/poster.pdf
    icon: "fas fa-image"

# Contents in a sticky sidebar left of the text, built from the ## and ### headings.
toc: auto
toc_sidebar: true

# One width for every section, text included: 920px, or the window less a 32px
# margin on each side when that is narrower. 920px is a little above the
# narrowest the simulator gets before its steps wrap and the box grows taller
# (about 900px). Phones keep Distill's own layout.
_styles: |
  @media (min-width: 768px) {
    body d-title,
    body d-byline,
    body d-article,
    body d-appendix {
      grid-template-columns: [screen-start] minmax(0, 1fr) [page-start kicker-start kicker-end middle-start text-start] minmax(0, 920px) [text-end middle-end gutter-start gutter-end page-end] minmax(0, 1fr) [screen-end];
    }
  }
  /* Planning notes while the write-up is drafted; delete each one once its section is written. */
  .plan-note {
    margin: 0 0 1.75rem;
    padding: 0.6rem 0.9rem;
    border: 1px dashed var(--global-divider-color);
    border-radius: 6px;
    font-size: 0.9rem;
  }
  .plan-note::before {
    content: "Plan";
    display: block;
    margin-bottom: 0.25rem;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  body d-article .plan-note,
  body d-article .plan-note::before,
  body d-article .plan-note p,
  body d-article .plan-note li {
    color: var(--global-text-color-light);
  }
  body d-article .plan-note ul {
    margin: 0;
    padding-left: 1.1rem;
  }
  /* An Issue heading and the paragraph that states it, in red: a tinted block with a red rule on
     the left. --ch-issue is the red (heading and rule), --ch-issue-bg the tint; each theme has its own.
     The roadmap at the end of Motivation is the same block in green. */
  .ch-issue {
    --ch-issue: #b42318;
    --ch-issue-bg: #faf2f1;
  }
  html[data-theme="dark"] .ch-issue {
    --ch-issue: #f97066;
    --ch-issue-bg: #322424;
  }
  /* A word in the text in the Issue red; as a link (to an Issue box), underlined.
     !important: the theme sets every d-article link's colour so. */
  body d-article .ch-red {
    color: #b42318 !important;
  }
  html[data-theme="dark"] body d-article .ch-red {
    color: #f97066 !important;
  }
  body d-article a.ch-red {
    border-bottom: 1px solid currentColor;
    text-decoration: none;
  }
  body d-article a.ch-red:hover {
    border-bottom-width: 2px;
  }
  /* A link to an Issue box stops it clear of the fixed navbar. */
  body d-article .ch-issue[id] {
    scroll-margin-top: 80px;
  }
  .ch-roadmap {
    --ch-issue: #067647;
    --ch-issue-bg: #f0f7f3;
  }
  html[data-theme="dark"] .ch-roadmap {
    --ch-issue: #47cd89;
    --ch-issue-bg: #202e28;
  }
  /* A finding from the benchmark: the same block in blue. */
  .ch-finding {
    --ch-issue: #175cd3;
    --ch-issue-bg: #eff4fa;
  }
  html[data-theme="dark"] .ch-finding {
    --ch-issue: #53b1fd;
    --ch-issue-bg: #202834;
  }
  body d-article .ch-roadmap > :last-child,
  body d-article .ch-finding > :last-child {
    margin-bottom: 0;
  }
  body d-article .ch-issue,
  body d-article .ch-roadmap,
  body d-article .ch-finding {
    /* The paragraph above adds 1em, so 0.5rem here makes the gaps above and below the same. */
    margin: 0.5rem 0 1.5rem;
    padding: 0.9rem 1.15rem;
    border-left: 3px solid var(--ch-issue);
    border-radius: 0 8px 8px 0;
    background: var(--ch-issue-bg);
  }
  /* !important: the theme sets every d-article heading's colour with !important. */
  body d-article .ch-issue h4 {
    margin-top: 0;
    color: var(--ch-issue) !important;
  }
  body d-article .ch-issue > :last-child {
    margin-bottom: 0;
  }
  /* Lists in these blocks (the rhetorical questions, the roadmap), and lists marked {: .ch-tight}:
     lines as close as a paragraph's. Put {: .ch-tight} on its own line above the list: below it,
     Prettier indents it into the last item and kramdown drops it. */
  body d-article .ch-questions ul,
  body d-article .ch-roadmap ul {
    margin: 0;
  }
  body d-article .ch-questions li,
  body d-article .ch-roadmap li,
  body d-article ul.ch-tight li {
    margin: 0 0 0.25rem;
  }
  body d-article .ch-questions li:last-child,
  body d-article .ch-roadmap li:last-child,
  body d-article ul.ch-tight li:last-child {
    margin-bottom: 0;
  }
  /* A question that folds its answer away: <details class="ch-more"><summary>question</summary>answer</details>.
     Closed by default; the question, in the link colour with a turning arrow, opens it.
     No panel (the theme gives every details one), so the fold stays a quiet aside. */
  body d-article details.ch-more {
    margin: 0.3rem 0 0;
    padding: 0;
    border-radius: 0;
    background: none;
  }
  body d-article details.ch-more > summary {
    display: block;
    width: fit-content;
    cursor: pointer;
    list-style: none;
    color: var(--global-theme-color);
  }
  body d-article details.ch-more > summary::-webkit-details-marker {
    display: none;
  }
  body d-article details.ch-more > summary::before {
    content: "";
    display: inline-block;
    margin-right: 0.5em;
    vertical-align: 0.1em;
    border-left: 6px solid currentColor;
    border-top: 4.5px solid transparent;
    border-bottom: 4.5px solid transparent;
    transition: transform 0.15s ease;
  }
  body d-article details.ch-more[open] > summary {
    margin-bottom: 0.3rem;
  }
  body d-article details.ch-more[open] > summary::before {
    transform: rotate(90deg);
  }
  body d-article details.ch-more > summary:hover {
    text-decoration: underline;
  }
  /* d-article is a grid, so margins add up instead of collapsing: a heading's bottom margin
     would stack on a figure box's top margin, or on the next heading's. Whatever comes straight
     after a heading starts at the heading's own margin, as text does. A figure may put one or
     two (unseen) style tags between the heading and its box. */
  body d-article h2 + h3,
  body d-article h2 + .ch-box,
  body d-article h3 + .ch-box,
  body d-article h2 + style + .ch-box,
  body d-article h3 + style + .ch-box,
  body d-article h2 + style + style + .ch-box,
  body d-article h3 + style + style + .ch-box {
    margin-top: 0;
  }

authors:
  - name: Chirag Vashist
    url: "https://serchirag.github.io/"
    affiliations:
      name: "<a href='https://sfuapex.com/'>APEX Lab</a>, SFU"
  - name: Vaibhav Santhosh
    url: "https://www.linkedin.com/in/vaibhav-santhosh-/"
    affiliations:
      name: "NITK Surathkal"
  - name: Tristan Engst
    url: "https://tristanengst.github.io/"
    affiliations:
      name: "<a href='https://sfuapex.com/'>APEX Lab</a>, SFU"
  - name: Yanshu Zhang
    url: "https://zvict.github.io/"
    affiliations:
      name: "<a href='https://sfuapex.com/'>APEX Lab</a>, SFU"
  - name: Ke Li
    url: "https://www.sfu.ca/~keli/"
    affiliations:
      name: "<a href='https://sfuapex.com/'>APEX Lab</a>, SFU &middot; Amii and CIFAR"
---

## Motivation

Image generation has advanced a lot over the last decade. Because a model is judged on thousands of generated images, checking each one by eye is not feasible. So we rely on automated metrics such as FID, FD<sub>DINOv2</sub> and Precision/Recall to compare models. These metrics play a quiet but central role: they shape which models are judged better, which trade-offs are visible, and where the field directs its effort. In relying on them, we implicitly trust that a better score means a better model.

<div class="ch-issue ch-questions" markdown="1">

- But what exactly do these metrics measure? What can they miss?
- What if I told you that a simple 2D example breaks every popular metric?
- Would you still trust the rankings established by them?

</div>

These questions grow more pressing as models improve at a remarkable pace. To start things off, consider a simple 2D example: two sets of pentagons that are _clearly different_. Can popular metrics tell them apart?

{% include chamfer/pentagon-sets.liquid %}

{% include chamfer/pentagon-sim.liquid id="pentagon" caption="<strong>A simple 2D test:</strong> Choose a metric to see how it compares the real and generated samples, step by step." %}

As shown above, existing metrics cannot tell these two visibly distinct sets apart <button type="button" class="ch-reveal" aria-controls="meme" aria-haspopup="dialog" aria-label="Optional meme" title="Optional meme">🥚</button>. Here is the roadmap for the blog:

{% include chamfer/meme.liquid id="meme" src="/assets/img/chamfer/meme/same-picture.jpg" width="894" height="1000" alt="Meme: asked to find the differences between five blue squares and six orange dots, popular evaluation metrics reply that they are the same picture." %}

<div class="ch-roadmap" markdown="1">

- First, we discuss how many popular metrics are uninformative about the different deficiencies of generative models.
- Next, we talk about existing metrics that aim to solve this problem, but end up being unreliable.
- Then, we talk about our proposed method, and how it is intuitive and solves the problems with existing metrics.
- Finally, we benchmark modern generative models using our metric, which reveals some surprising trends.

</div>

## Background

### Distributional Metrics {#distributional}

This family of metrics includes popular metrics like FID <d-cite key="fid"></d-cite>, FD<sub>DINOv2</sub> <d-cite key="dgm-eval"></d-cite>, KID <d-cite key="kid"></d-cite> and CMMD <d-cite key="rethinking-fid"></d-cite>, among others. They reduce the discrepancy between two distributions to a **single symmetric** score.

<!-- A single score cannot tell apart different failure modes of a generative model, and we discuss that <a class="ch-red" href="#issue-conflation">shortly</a>. -->

<!-- Before we do that, here is a brief overview of the two main lines of work:

- **FD under a Gaussian assumption:** FID <d-cite key="fid"></d-cite>, FD<sub>DINOv2</sub> <d-cite key="dgm-eval"></d-cite> and FDr<sup>K</sup> <d-cite key="yang2026representationfrechetlossvisual"></d-cite> reduce the real and generated distributions to a Gaussian each, and measure how far apart the two Gaussians are.
  <details class="ch-more"><summary>But does it make sense to do this?</summary>Not really. Since the full feature distributions are summarized by a Gaussian, these metrics only compare the first two moments of the distributions. If two distinct sets have the same mean and covariance (as shown in the <a href="#pentagon">pentagon example</a>), these metrics give a perfect score of zero, even though the sets are clearly different.</details>
- **MMD-based metrics:** A different line of work, such as KID <d-cite key="kid"></d-cite> and CMMD <d-cite key="rethinking-fid"></d-cite>, uses Maximum Mean Discrepancy (MMD) <d-cite key="mmd-test"></d-cite> to compare the two sets. -->

<div class="ch-issue" id="issue-conflation" markdown="1">

#### Issue: A single score conflates Fidelity and Coverage

A single symmetric score tells how large the discrepancy between two distributions is, but not where it comes from. A generative model can be deficient along two distinct axes: **fidelity**, whether its samples look realistic, and **coverage**, whether it covers the full range of the real data. A single symmetric number conflates these two axes, making it hard to meaningfully analyze and compare the performance of different generative models.

</div>

Consider the illustration below, which shows three generative models:

{% include chamfer/conflation.liquid id="conflation" caption="<strong>Distributional metrics conflate fidelity and coverage:</strong> Each score is the squared MMD with a Gaussian kernel (bandwidth σ = 1). Reported scores are multiplied by 100." %}

Let us score each model with Maximum Mean Discrepancy (MMD) <d-cite key="mmd-test"></d-cite>, which is used by metrics like KID and CMMD. Any reasonable metric would rank Model A better than Model B and Model C, which MMD does. However, a single symmetric score can assign the same value to Model B and Model C, even when they are deficient in very different ways.

This can be demonstrated by a practical example too. The illustration below shows random samples from BigGAN <d-cite key="brock2018large"></d-cite> and IMM (1 step) <d-cite key="zhou2025inductive"></d-cite> for different ImageNet classes. Looking at the samples, one can see that IMM has more visually diverse samples. Yet FID ranks BigGAN ahead (6.67 vs 8.11) and does not capture this obvious visual difference.

{% include chamfer/imm-biggan.liquid id="imm-biggan" caption="<strong>Random samples for four ImageNet classes:</strong> Samples from IMM look more visually diverse, yet FID ranks BigGAN above IMM." %}

### Disentangled Metrics {#disentangled}

To address this limitation, disentangled metrics such as Precision/Recall <d-cite key="improved-pr"></d-cite> and Density/Coverage <d-cite key="density-and-coverage"></d-cite> have been proposed, which report two scores separately: one for fidelity and another for coverage. Although they aim to solve the problem of conflation, the formulation of existing metrics introduces a new set of problems, which makes them <a class="ch-red" href="#issue-inflated-balls">unreliable</a>.

To understand these problems, we first take a look at how current disentangled metrics work. They have two core steps:

1. **Manifold approximation:** Approximate one distribution by placing an isotropic ball around every sample. The radius is set by the distance of the sample to its k-th nearest neighbour in the same set.
2. **Binary membership test:** Use binary membership to check whether other samples from the other distribution lie in this approximated manifold.

The [pentagon example](#pentagon) above walks through both steps visually for different metrics.

<!-- <div class="ch-issue" id="issue-inflated-balls" markdown="1">

#### Issue: Inflated Balls and a Binary Test

In practice, these metrics are unreliable even in simple 2D cases: in the [pentagon example](#pentagon), two clearly different sets get perfect scores. Isotropic balls cover not only regions along the true manifold, but also large off-manifold regions far from any real data. Since these metrics rely only on binary membership tests on the approximated support, samples that are far from the true manifold can still be counted as valid, as long as they fall inside some ball.

</div> -->

<div class="ch-issue" id="issue-inflated-balls" markdown="1">

#### Issue: A binary test that can be gamed

The binary test evaluates whether a sample is close enough to a data point by thresholding the distance. This threshold can change as the distance changes. Hence, it is possible to game the metric by making the threshold more lenient, through increasing the distance between samples and data points. The test only registers a binary decision: how close the sample is to the data point does not matter as long as its distance is below the threshold. A sample just below the threshold may be of poor quality, but the metric can be oblivious to this and still count it as valid.

We show that these metrics can be gamed: they can assign a perfect score to two very distinct sets as long as the points are sufficiently far apart (see the [pentagon example](#pentagon)).

</div>

A simple experiment shows this on real images. We take 5K random LAION-5B images <d-cite key="laion5b"></d-cite> and distort each one: we encode it with a pretrained Stable Diffusion VAE <d-cite key="stable-diffusion"></d-cite>, add Gaussian noise with standard deviation $$\sigma$$ to the latent, and decode it back. This gives us distorted versions of the original images.

{% include chamfer/inflated-ball.liquid id="inflated-ball" caption="<strong>Inflated balls hide distortions:</strong> Distorted images are visibly different from their original counterparts. However, since they stay inside the ball, they are counted as valid." %}

The distorted images are visibly worse, yet existing disentangled metrics barely register this change. As long as distorted samples stay inside the inflated balls, the binary membership test counts them as valid. The complete results can be found in the [paper](https://arxiv.org/pdf/2611.40442).

## Proposed Metric {#proposed}

We propose a disentangled metric that reports fidelity and coverage separately, without performing a binary membership test on inflated estimated supports. We instead consider using nearest-neighbour search directly across the real and generated sets, giving us a simple distance-based view of both fidelity and coverage.

Consider two sets $$P_n$$ and $$Q_m$$. For a query point $$x \sim P_n$$, we measure its discrepancy from $$Q_m$$ by averaging the distances to its $$K$$ nearest neighbours in $$Q_m$$. The total discrepancy from $$P_n$$ to $$Q_m$$ is then obtained by averaging this quantity over points drawn from $$P_n$$:

$$
d(P_n,Q_m) = \mathbb{E}_{x \sim P_n}\left[\frac{1}{K}\sum_{j=1}^{K} \lVert f(x) - f(y_{j}^{*}) \rVert_{2} \right],
$$

where $$y_{1}^{*}, \ldots, y_{K}^{*}$$ are the $$K$$ nearest neighbours of $$x$$ in $$Q_m$$, ordered by distance in feature space $$f$$.

### Chamfer-Fidelity {#fidelity}

Taking $$P_n$$ to be the generated samples and $$Q_m$$ the real ones, $$d(P_n, Q_m)$$ measures how close generated samples are to real samples. We call it **Chamfer-Fidelity**. The illustration below shows why this works: as the distance of an image from its real nearest neighbour increases, the image looks less realistic.

{% include chamfer/nn-explorer.liquid id="nn-fidelity" direction="fidelity" caption="<strong>Intuition behind Chamfer-Fidelity:</strong> For a <b class='nnx-gen'>generated</b> image, find its nearest neighbours in the <b class='nnx-real'>real</b> set. Generated images are samples from IMM-XL with 8 steps <d-cite key='zhou2025inductive'></d-cite>, and real images are from ImageNet-1K. We use Inception-v3 features to find the nearest neighbours." %}

### Chamfer-Coverage {#coverage}

Reversing the direction, $$d(Q_m, P_n)$$ measures how well the generated samples cover the real ones. We call it **Chamfer-Coverage**. The illustration below provides the intuition: as the distance of a real image from its generated nearest neighbour increases, it indicates that the generator has missed this mode.

{% include chamfer/nn-explorer.liquid id="nn-coverage" direction="coverage" caption="<strong>Intuition behind Chamfer-Coverage:</strong> For a <b class='nnx-real'>real</b> image, find its nearest neighbours in the <b class='nnx-gen'>generated</b> set. Generated images are samples from IMM-XL with 8 steps <d-cite key='zhou2025inductive'></d-cite>, and real images are from ImageNet-1K. We use Inception-v3 features to find the nearest neighbours." %}

{% comment %}
Still to write in the Chamfer section: the formulation (just give the formula).
{% endcomment %}

## Benchmarking Modern Models {#benchmarking}

{% include chamfer/ranking-chart.liquid id="ranking" caption="<strong>Fidelity and coverage for class-conditional ImageNet 256:</strong> 100K generated samples vs 100K reference samples, using normalized DINOv2-Giant features. Marker area shows model size. Hover or click a model to see its best and worst samples ranked by Chamfer-Fidelity." %}

Our metric reveals some interesting trends, and overturns a few accepted notions.

<div class="ch-finding" markdown="1">

In the last few years, several few-step generative models (like IMM <d-cite key="zhou2025inductive"></d-cite>, iMF <d-cite key="geng2025improved"></d-cite> and Drifting <d-cite key="deng2026generative"></d-cite>) have claimed to match or beat multi-step diffusion models such as DiT <d-cite key="peebles2023scalable"></d-cite>. Those comparisons rested mostly on FID, which, [as we showed](#pentagon), can be gamed. Under our metric, they still lag behind DiT. We explore this qualitatively in the [next section](#qualitative).

</div>

## Qualitative Analysis {#qualitative}

Chamfer distance is an average of per-sample distances, each measuring how far each image is from the other set.

{: .ch-tight}

- Unlike FD metrics, it does not reduce a distribution to a Gaussian, and keeps each image's contribution to the score.
- Unlike Precision/Recall and other ball-based metrics, it does not threshold each image to a binary decision.

As a consequence, each image contributes a real-valued distance to the score, which is more informative than a binary in/out decision. The final score is simply an aggregate of these per-sample distances. It can be traced back to the images that produce it, which allows for further fine-grained analysis. Below, we use these per-sample distances to break down the performance of a model by class and to compare models on fidelity and on coverage.

{% include chamfer/fidelity-density.liquid id="class-density" data="class_density" images="/assets/img/chamfer/class/" stack=true caption="<strong>Per-sample Chamfer-Fidelity within a class:</strong> Distances of 1,000 generated samples per class to their nearest real image; the dashed line is the class mean. Image quality decreases as distance grows. Note that the performance of both models is not uniform across classes: they model some classes, such as cheeseburger, considerably better than others, such as hot-air balloon. This view also allows comparison between models on a single class." %}

{% include chamfer/fidelity-density.liquid id="fidelity-density" caption="<strong>Per-sample Chamfer-Fidelity across models:</strong> Distance from each generated sample to its nearest real image. Note that the distributions differ for different models. For DiT-XL/2, most samples lie relatively close to their nearest real image, while the opposite is true for StyleGAN-XL. This difference is reflected in their respective Chamfer-Fidelity scores, which are the means (dashed lines) of the distributions. FID, in contrast, does not provide such analysis out-of-the-box and rates the two models as similar (1.92 for DiT-XL/2 and 2.09 for StyleGAN-XL)." %}

{% include chamfer/fidelity-density.liquid id="coverage-density" data="coverage_density" images="/assets/img/chamfer/coverage/" note="Each row: the real image whose distance is closest to the marker, and the model's generated sample nearest to it." caption="<strong>Per-sample Chamfer-Coverage:</strong> Distance from each real image to the model's nearest generated sample; dashed lines mark each model's mean. DiT-XL/2 has a lower mean than StyleGAN-XL (53.9 vs 62.6), consistent with its better Chamfer-Coverage. Real images with a small distance have a close match in the generated set, while those with a large distance do not. Hence, per-sample Chamfer-Coverage shows which real images a model fails to represent." %}

{% comment %}
Code and a full write-up are coming soon.
{% endcomment %}

{% include chamfer/heading-links.liquid %}

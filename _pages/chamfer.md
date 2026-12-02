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
  - We introduce a simple, principled replacement that is principled, intuitive and fast.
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

Image generation has advanced remarkably over the last decade. Because a model is judged on thousands of generated images, checking each one by eye is not feasible. So we rely on automated metrics such as FID and Precision/Recall to compare between models. These metrics play a quiet but central role: they shape which models are judged better, which trade-offs are visible, and where the field directs its effort.

In relying on them, we implicitly trust that a better score means a better model. But what exactly do these numbers measure, and what can they miss? The question grows more pressing as models improve at a remarkable pace. To build this intuition, consider a simple 2D example: two sets of pentagons that are clearly different. Can popular metrics tell them apart?

{% include chamfer/pentagon-sets.liquid %}

{% include chamfer/pentagon-sim.liquid id="pentagon" caption="<strong>A simple 2D test:</strong> Choose a metric to see how it compares the real and generated samples, step by step." %}

As shown above, existing metrics cannot tell these two visibly distinct sets apart. <button type="button" class="ch-reveal" aria-controls="meme" aria-haspopup="dialog" aria-label="Optional meme" title="Optional meme">🥚</button>

{% include chamfer/meme.liquid id="meme" src="/assets/img/chamfer/meme/same-picture.jpg" width="894" height="1000" alt="Meme: asked to find the differences between five blue squares and six orange dots, popular evaluation metrics reply that they are the same picture." %}

Before we talk about our proposed metric, we will discuss the existing evaluation metrics in detail, including their shortcomings.

## Background

### Distributional Metrics

This family of metrics report the discrepancy between two distributions as a **single symmetric** score. Here are some popular examples of such metrics:

- **FD under a Gaussian assumption:** This line of work includes popular metrics like FID <d-cite key="fid"></d-cite>, FD<sub>DINOv2</sub> <d-cite key="dgm-eval"></d-cite> and FDr<sup>K</sup> <d-cite key="yang2026representationfrechetlossvisual"></d-cite>. They embed the real and generated images with a pretrained encoder, fit a Gaussian to each set and report the Fréchet distance between the Gaussians. Since the full feature distributions are summarized by a Gaussian, these metrics only compare the first two moments of the distributions. If two distinct sets have the same mean and covariance (as shown in the [pentagon example](#pentagon)), these metrics give a perfect score of zero, even though the sets are clearly different.
- **MMD-based metrics:** A different line of work, such as KID <d-cite key="kid"></d-cite> and CMMD <d-cite key="rethinking-fid"></d-cite>, avoids the Gaussian assumption altogether by comparing the two sets through Maximum Mean Discrepancy (MMD) <d-cite key="mmd-test"></d-cite>.

#### Issue: Conflating Fidelity and Coverage

Regardless of formulation, these metrics suffer from a broader problem. A single symmetric score tells how large the discrepancy between two distributions is, but not where it comes from. A generative model can be deficient along two distinct axes: **fidelity**, whether its samples look realistic, and **coverage**, whether it covers the full range of the real data. A single symmetric number conflates these two axes, making it hard to meaningfully analyze and compare the performance of different generative models.

Consider the illustration below, which shows three generative models:

{% include chamfer/conflation.liquid id="conflation" caption="<strong>Distributional metrics conflate fidelity and coverage:</strong> Each score is the squared MMD with a Gaussian kernel (bandwidth σ = 1). Reported scores are multiplied by 100." %}

Let us score each model with MMD. Any reasonable metric would rank Model A better than Model B and Model C, which MMD does. However, a single symmetric score can assign the same value to Model B and Model C, even when they are deficient in very different ways.

This can be demonstrated by a practical example too. The illustration below shows random samples from BigGAN <d-cite key="brock2018large"></d-cite> and IMM (1 step) <d-cite key="zhou2025inductive"></d-cite> for different ImageNet classes. Looking at the samples, one can see that IMM has more visually diverse samples. Yet FID ranks BigGAN ahead (6.67 vs 8.11) and does not capture this obvious visual difference.

{% include chamfer/imm-biggan.liquid id="imm-biggan" caption="<strong>Random samples for four ImageNet classes:</strong> Samples from IMM look more visually diverse, yet FID ranks BigGAN above IMM." %}

### Disentangled Metrics

To address this limitation, disentangled metrics have been proposed that measure performance of generative models along two separate axes. Most existing disentangled metrics follow the _KNN-ball framework_, first introduced with Precision and Recall <d-cite key="improved-pr"></d-cite>. Follow-ups such as Density/Coverage <d-cite key="density-and-coverage"></d-cite> and Symmetric Precision/Recall <d-cite key="assym-pr"></d-cite> change the scoring rule, but the principle remains the same:

1. Manifold Approximation: Approximate one distribution by place an isotropic ball around every sample. The radius is set by the distance of the sample to its k-th nearest neighbour in the same set.
2. Binary membership test: Use binary membership to check whether other samples from the other distribution lie in this approximated manifold.

The [pentagon example](#pentagon) above walks through both steps visually for different metrics.

#### Issue: Inflated Balls and a Binary Test

In practice, these metrics are unreliable even in simple 2D cases: in the [pentagon example](#pentagon), two clearly different sets get perfect scores. Isotropic balls cover not only regions along the true manifold, but also large off-manifold regions far from any real data. Since these metrics rely only on binary membership tests on the approximated support, samples that are far from the true manifold can still be counted as valid, as long as they fall inside some ball.

A simple experiment shows this on real images. We take 5K random LAION-5B images <d-cite key="laion5b"></d-cite> and distort each one: we encode it with a pretrained Stable Diffusion VAE <d-cite key="stable-diffusion"></d-cite>, add Gaussian noise with standard deviation $$\sigma$$ to the latent, and decode it back. A larger $$\sigma$$ gives a stronger distortion.

{% include chamfer/inflated-ball.liquid id="inflated-ball" caption="<strong>Inflated balls hide distortions:</strong> As the noise level rises, the distorted images move away from the manifold. However, since they stay inside the ball, they are counted as real." %}

As the noise grows, the distorted images get visibly worse, yet the KNN-ball metrics barely register this change. As long as distorted samples stay inside the inflated balls, the binary membership test counts them as valid. The complete results can be found in the [paper](https://arxiv.org/pdf/2611.40442).

## Proposed Metric

We propose a disentangled metric that reports fidelity and diversity separately, without performing a binary membership test on inflated estimated supports. We instead consider using nearest-neighbor search directly across the real and generated sets, giving us a simple distance-based view of both fidelity and diversity.

Consider two sets $$P$$ and $$Q$$. For a query point $$x \sim P$$, we measure its discrepancy from $$Q$$ by averaging the distances to its $$K$$ nearest neighbors in $$Q_m$$. The total discrepancy from $$P$$ to $$Q$$ is then obtained by averaging this quantity over points drawn from $$P$$:

$$
d(P_n,Q_m) = \mathbb{E}_{x \sim P_n}\left[\frac{1}{K}\sum_{j=1}^{K} \lVert f(x) - f(y_{j}^{*}) \rVert_{2} \right],
$$

where $$y_{1}^{*}, \ldots, y_{K}^{*}$$ are the $$K$$ nearest neighbors of $$x$$ in $$Q_m$$, ordered by distance in feature space $$f$$.

### Chamfer-Fidelity

Taking $$P_n$$ to be the generated samples and $$Q_m$$ the real ones, $$d(P_n, Q_m)$$ measures how close generated samples are to real samples. We call it **Chamfer-Fidelity**. The illustration below shows why this works: as the distance of an image from its real nearest neighbour increases, the image looks less realistic.

{% include chamfer/nn-explorer.liquid id="nn-fidelity" direction="fidelity" caption="<strong>Intuition behind Chamfer-Fidelity:</strong> For a <b class='nnx-gen'>generated</b> image, find its nearest neighbours in the <b class='nnx-real'>real</b> set. Generated images are samples from IMM-XL with 8 steps <d-cite key='zhou2025inductive'></d-cite>, and real images are from ImageNet-1K. We use Inception-v3 features to find the nearest neighbours." %}

### Chamfer-Coverage

Reversing the direction, $$d(Q_m, P_n)$$ measures how well the generated samples cover the real ones. We call it **Chamfer-Coverage**. The illustration below provides the intuition: as the distance of a real image from its generated nearest neighbour increases, it indicates that the generator has missed this mode.

{% include chamfer/nn-explorer.liquid id="nn-coverage" direction="coverage" caption="<strong>Intuition behind Chamfer-Coverage:</strong> For a <b class='nnx-real'>real</b> image, find its nearest neighbours in the <b class='nnx-gen'>generated</b> set. Generated images are samples from IMM-XL with 8 steps <d-cite key='zhou2025inductive'></d-cite>, and real images are from ImageNet-1K. We use Inception-v3 features to find the nearest neighbours." %}

{% comment %}
Still to write in the Chamfer section: the formulation (just give the formula).
{% endcomment %}

## Benchmarking modern models

{% include chamfer/ranking-chart.liquid id="ranking" caption="<strong>Fidelity and coverage for class-conditional ImageNet 256:</strong> 100K generated samples vs 100K reference samples, using normalized DINOv2-Giant features. Marker area shows model size. Hover or click a model to see its best and worst samples ranked by Chamfer-Fidelity" %}

## Qualitative Analysis

Chamfer distance is an average of per-sample distances, each measuring how far one image is from the other set. Hence, every score can be traced back to the images that produce it. Below, we use these per-sample distances to break down the performance of a model by class and to compare models on fidelity and on coverage.

{% include chamfer/fidelity-density.liquid id="class-density" data="class_density" images="/assets/img/chamfer/class/" stack=true caption="<strong>Per-sample Chamfer-Fidelity within a class:</strong> Distances of 1,000 generated samples per class to their nearest real image; the dashed line is the class mean. Image quality decreases as distance grows. Note that the performance of both models is not uniform across classes: they model some classes, such as cheeseburger, considerably better than others, such as hot-air balloon. This view also allows comparision between models on a single class." %}

{% include chamfer/fidelity-density.liquid id="fidelity-density" caption="<strong>Per-sample Chamfer-Fidelity across models:</strong> Distance from each generated sample to its nearest real image. Note that the distributions differ for different models. For DiT-XL/2, most samples lie relatively close to their nearest real image, while the opposite is true for StyleGAN-XL. This difference is reflected in their respective Chamfer-Fidelity scores, which are the means (dashed lines) of the distributions. FID, in contrast, does not provide such analysis out-of-the-box and rates the two models as similar (1.92 for DiT-XL and 2.09 for StyleGAN-XL)." %}

{% include chamfer/fidelity-density.liquid id="coverage-density" data="coverage_density" images="/assets/img/chamfer/coverage/" note="Each row: the real image whose distance is closest to the marker, and the model's generated sample nearest to it." caption="<strong>Per-sample Chamfer-Coverage:</strong> Distance from each real image to the model's nearest generated sample; dashed lines mark each model's mean. DiT-XL/2 has a lower mean than StyleGAN-XL (53.9 vs 62.6), consistent with its better Chamfer-Coverage. Real images with a small distance have a close match in the generated set, while those with a large distance do not. Hence, per-sample Chamfer-Coverage shows which real images a model fails to represent." %}

{% comment %}
Code and a full write-up are coming soon.
{% endcomment %}

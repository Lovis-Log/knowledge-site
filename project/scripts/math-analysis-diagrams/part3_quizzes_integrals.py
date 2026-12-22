"""Part 3 SVG generators: Quizzes (31, 34, 35) and Integrals (33, 36, 38)."""

from __future__ import annotations

import math
from svg_core import C, Plot2D, SvgCanvas, fmt


def gen_31_floor_sinx_sine_iter() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "课堂测验 · 极限、连续与微分",
        "填空第 2 题 [sin x] 间断点 与 计算第 4 题正弦迭代极限",
        "左图：f(x) = [sin x] 在 (0, 2π) 的精确阶梯图像（注意 3π/2 处连续！）；右图：aₙ₊₁ = sin aₙ 收敛及 √n·aₙ → √3",
        "teal",
    )

    # Left: f(x) = floor(sin x) on (0, 2*pi)
    x, y, w, h = svg.card(36, y0, 514, 464, "填空第 2 题：f(x) = [sin x] 在 (0, 2π)", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.25,
        6.6,
        -1.55,
        1.55,
        xlabel="x",
        ylabel="y",
        xticks=[(math.pi / 2, "π/2"), (math.pi, "π"), (1.5 * math.pi, "3π/2"), (2 * math.pi, "2π")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    # Faint reference sin x
    p1.curve(math.sin, 0.0, 2 * math.pi, color=C["divider"], stroke_width=2.2, dash="5,4")
    # Step segments of [sin x]:
    # (0, pi/2): 0; at pi/2: 1; (pi/2, pi): 0; at pi: 0 (since sin(pi)=0 -> [0]=0); (pi, 2pi): -1!
    p1.curve(lambda t: 0.0, 0.02, math.pi / 2 - 0.03, color=C["teal"], stroke_width=4.0)
    p1.curve(lambda t: 0.0, math.pi / 2 + 0.03, math.pi, color=C["teal"], stroke_width=4.0)
    p1.curve(lambda t: -1.0, math.pi + 0.03, 2 * math.pi - 0.03, color=C["teal"], stroke_width=4.0)
    # Endpoints and special dots
    p1.dot(0, 0, r=5.2, fill=C["teal"], hollow=True)
    p1.dot(math.pi / 2, 0, r=5.6, fill=C["teal"], hollow=True)
    p1.dot(math.pi / 2, 1.0, r=6.2, fill=C["rust"])
    p1.dot(math.pi, 0, r=5.6, fill=C["teal"])
    p1.dot(math.pi, -1.0, r=5.6, fill=C["teal"], hollow=True)
    p1.dot(1.5 * math.pi, -1.0, r=5.6, fill=C["olive"])
    p1.dot(2 * math.pi, -1.0, r=5.2, fill=C["teal"], hollow=True)

    p1.label(math.pi / 2, 1.0, "可去间断 (π/2, 1)", dx=10, dy=-6, size=18, fill=C["rust"])
    p1.label(math.pi, -0.42, "跳跃 x=π（跃度 −1）", dx=10, dy=6, size=17.5, fill=C["rust"])
    p1.label(1.5 * math.pi, -1.0, "3π/2 连续！", dx=0, dy=-16, size=18, fill=C["olive"], anchor="middle")
    p1.label(0.9, 0.72, "sin x（参考）", size=17, fill=C["muted"], anchor="middle")
    svg.text(x + w / 2, y + 382, "3π/2 两侧 sin x 略大于 −1，取整仍为 −1，故该点连续", size=18.5, fill=C["ink"], weight="700", anchor="middle")

    # Right: Q2.4 a_1 = sin 1, a_{n+1} = sin a_n and sqrt(n)*a_n -> sqrt(3)
    x, y, w, h = svg.card(570, y0, 514, 464, "计算第 4 题：aₙ₊₁ = sin aₙ 与 √n·aₙ → √3", title_color=C["rust"], num="②")
    # Compute exact sequence up to n=40
    a_seq = [math.sin(1.0)]
    for _ in range(39):
        a_seq.append(math.sin(a_seq[-1]))
    ns = list(range(1, 41))
    scaled = [math.sqrt(n) * a_seq[n - 1] for n in ns]

    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        42,
        0.0,
        2.05,
        xlabel="n",
        ylabel="",
        xticks=[(10, "10"), (20, "20"), (30, "30"), (40, "40")],
        yticks=[(0.5, "0.5"), (1.0, "1.0"), (math.sqrt(3), "√3")],
        show_origin=False,
    )
    p2.hline(math.sqrt(3), 0, 42, color=C["rust"], width=2.0, dash="6,4")
    svg.polyline([p2.pt(n, v) for n, v in zip(ns, a_seq)], stroke=C["teal"], stroke_width=3.0, clip=p2.clip)
    svg.polyline([p2.pt(n, v) for n, v in zip(ns, scaled)], stroke=C["rust"], stroke_width=3.2, clip=p2.clip)
    for idx in [0, 4, 9, 19, 39]:
        p2.dot(ns[idx], a_seq[idx], r=4.4, fill=C["teal"])
        p2.dot(ns[idx], scaled[idx], r=4.4, fill=C["rust"])
    p2.label(22, math.sqrt(3) + 0.08, "渐近极限 √3 ≈ 1.732", size=18.5, fill=C["rust"], anchor="middle")
    p2.label(22, scaled[21] - 0.24, "√n · aₙ（经 Stolz 证 n aₙ² → 3）", size=18, fill=C["rust"], anchor="middle")
    p2.label(22, a_seq[21] + 0.20, "aₙ ↘ 0（慢衰减 ~ √(3/n)）", size=18, fill=C["teal"], anchor="middle")
    svg.text(x + w / 2, y + 382, "把 n aₙ² 写成 n / (1/aₙ²) 套 Stolz，精确抓出衰减阶 √(3/n)", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：x=π/2 是孤立高点（左右极限 0 ≠ 函数值 1），为可去间断；x=π 左侧取 0、右侧取 −1，为跳跃间断。",
            "右图：数值核算 n=40 时 a₄₀ ≈ 0.261、√40·a₄₀ ≈ 1.652，继续增大缓慢逼近 √3 ≈ 1.732。",
        ],
    )
    return svg.render()


def gen_31_sqrt_uniform_cont() -> str:
    svg = SvgCanvas(1120, 800)
    y0 = svg.header(
        "课堂测验 · 计算第 3 题",
        "证明 √x 在 [0, +∞) 一致连续的“两段重叠拼接法”",
        "为何必须让两段 [0, 2] 与 [1, +∞) 重叠长度 1？因为取 δ ≤ 1 后，任意相距 < δ 的两点必共落同一段",
        "olive",
    )

    # Left: Curve sqrt(x) with overlapping intervals [0,2] and [1,+inf)
    x, y, w, h = svg.card(36, y0, 620, 446, "重叠区间 [0, 2] ∪ [1, +∞) 的几何机制", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        322,
        -0.15,
        5.5,
        -0.25,
        2.6,
        xlabel="x",
        ylabel="√x",
        xticks=[(1, "1"), (2, "2"), (4, "4")],
        yticks=[(1, "1"), (2, "2")],
    )
    # Shade [0, 2] in teal_bg and [1, 5.5] in olive_bg, making [1, 2] visibly overlap in gold_bg!
    svg.rect(p1.sx(0), p1.sy(2.5), p1.sx(1) - p1.sx(0), p1.sy(0) - p1.sy(2.5), fill=C["teal_bg"], opacity=0.55, clip=p1.clip)
    svg.rect(p1.sx(1), p1.sy(2.5), p1.sx(2) - p1.sx(1), p1.sy(0) - p1.sy(2.5), fill=C["gold_bg"], opacity=0.82, clip=p1.clip)
    svg.rect(p1.sx(2), p1.sy(2.5), p1.sx(5.4) - p1.sx(2), p1.sy(0) - p1.sy(2.5), fill=C["olive_bg"], opacity=0.55, clip=p1.clip)
    p1.vline(1.0, 0, 2.5, color=C["gold"], width=1.8, dash="5,4")
    p1.vline(2.0, 0, 2.5, color=C["gold"], width=1.8, dash="5,4")
    p1.curve(math.sqrt, 0.0, 5.35, samples=260, color=C["ink"], stroke_width=3.4)
    # Mark a sample pair across x=1 (e.g. 0.7 and 1.4, dist 0.7 < 1 -> both in [0,2])
    p1.dot(0.7, math.sqrt(0.7), r=5.2, fill=C["rust"])
    p1.dot(1.4, math.sqrt(1.4), r=5.2, fill=C["rust"])
    svg.line(p1.sx(0.7), p1.sy(math.sqrt(0.7)), p1.sx(1.4), p1.sy(math.sqrt(1.4)), stroke=C["rust"], stroke_width=2.2)
    p1.label(0.52, 2.22, "[0, 2]", size=18, fill=C["teal"], anchor="middle")
    p1.label(0.52, 1.82, "Cantor δ₀", size=16.5, fill=C["teal"], anchor="middle")
    p1.label(1.5, 2.22, "重叠带 [1,2]", size=18, fill=C["gold"], anchor="middle")
    p1.label(1.5, 1.92, "宽 = 1", size=17, fill=C["gold"], anchor="middle")
    p1.label(3.7, 2.22, "[1, +∞)", size=18.5, fill=C["olive"], anchor="middle")
    p1.label(3.7, 1.92, "斜率 ≤ 1/2 ⇒ δ=2ε", size=17, fill=C["olive"], anchor="middle")
    p1.label(1.5, 0.45, "跨界点对 (|x₂−x₁|<1) 必同属某一段", size=17.5, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 362, "取 δ = min{ 1, 2ε, δ₀ }：防跨段失联（缺“1”则拼接失效！）", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Comparison of Proof 1 vs Proof 2
    x, y, w, h = svg.card(676, y0, 408, 446, "两种证明路线对照", title_color=C["olive"], num="②")
    svg.rect(x + 12, y + 10, w - 24, 166, rx=12, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.5)
    svg.text(x + 24, y + 38, "证明一（通用拼接套路）", size=19, fill=C["teal"], weight="700")
    svg.text(x + 24, y + 70, "• 近端 [0,2]：闭区间连续 ⇒ δ₀", size=17.5, fill=C["ink"])
    svg.text(x + 24, y + 100, "• 远端 [1,+∞)：分母 √x₁+√x₂ ≥ 2", size=17.5, fill=C["ink"])
    svg.text(x + 24, y + 130, "• 重叠宽 = 1 ⇒ δ = min{1, 2ε, δ₀}", size=17.5, fill=C["rust"], weight="700")
    svg.text(x + 24, y + 158, "适用于一切“有水平/平缓渐近”的函数", size=16.5, fill=C["muted"])

    svg.rect(x + 12, y + 194, w - 24, 166, rx=12, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.5)
    svg.text(x + 24, y + 222, "证明二（一步全局不等式）", size=19, fill=C["olive"], weight="700")
    svg.text(x + 24, y + 256, "利用次可加性（x₂ ≥ x₁ ≥ 0）：", size=17.5, fill=C["ink"])
    svg.text(x + 24, y + 290, "|√x₂ − √x₁| ≤ √|x₂ − x₁|", size=20, fill=C["olive"], weight="700", math_font=True)
    svg.text(x + 24, y + 324, "直接取 δ = ε²，全区间 [0, +∞) 一步到位", size=17.5, fill=C["ink"])
    svg.text(x + 24, y + 350, "（注意 x₁ = 0 时取等号，端点须含 0）", size=16.5, fill=C["muted"])

    svg.footer_notes(
        634,
        [
            "如果只把 [0,+∞) 切成无重叠的 [0,1] 和 [1,+∞)，那么跨过 x=1 的一对点（如 0.99 与 1.01）无法直接套用任一段的不等式。",
            "留出宽为 1 的重叠缓冲区 [1,2] 并把 δ 限在 ≤ 1 内，就能保证 min(x₁,x₂) ≥ 1 或 max(x₁,x₂) ≤ 2 必居其一。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_33_integrable_venn() -> str:
    svg = SvgCanvas(1120, 800)
    y0 = svg.header(
        "第 24 讲 · 定积分（可积函数类）",
        "闭区间 [a, b] 上函数可积性的包含层级图景",
        "有界是可积的必要条件（非充分）；连续、单调、有限间断有界函数均落入 Riemann 可积圈内",
        "teal",
    )

    # Full-width nested Venn diagram card
    x, y, w, h = svg.card(36, y0, 1048, 446, "包含关系：连续 ⊂ 有限间断有界 / 单调 ⊂ Riemann 可积 R[a,b] ⊂ 有界函数", title_color=C["teal"])
    # Outer box: Bounded functions
    svg.rect(x + 22, y + 12, w - 44, 344, rx=20, fill=C["rust_bg"], stroke=C["rust"], stroke_width=2.2)
    svg.text(x + 42, y + 46, "有界函数（可积的必要条件）", size=22, fill=C["rust"], weight="700")
    # Dirichlet counterexample badge in outer ring (top-right)
    svg.rect(x + w - 332, y + 32, 290, 98, rx=12, fill=C["card"], stroke=C["rust"], stroke_width=2.0, dash="6,4")
    svg.text(x + w - 187, y + 64, "✘ 不可积经典反例", size=20, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + w - 187, y + 92, "Dirichlet 函数 D(x) ∈ {0, 1}", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w - 187, y + 118, "处处不连续，上和=b−a ≠ 下和=0", size=17, fill=C["muted"], anchor="middle")

    # Middle rounded rect: Riemann integrable R[a, b]
    svg.rect(x + 44, y + 64, 650, 276, rx=20, fill=C["teal_bg"], stroke=C["teal"], stroke_width=2.4)
    svg.text(x + 66, y + 98, "Riemann 可积函数类 R[a, b]（振幅和 ΣωᵢΔxᵢ → 0）", size=21, fill=C["teal"], weight="700")
    # Two overlapping ovals inside R[a, b]: Monotone (left-bottom) and Finite-discontinuity bounded (right-bottom)
    svg.ellipse(x + 240, y + 216, 174, 96, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.2, opacity=0.78)
    svg.ellipse(x + 480, y + 216, 188, 96, fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.2, opacity=0.72)
    # Inner intersection oval: Continuous C[a, b]
    svg.ellipse(x + 356, y + 216, 98, 62, fill=C["card"], stroke=C["plum"], stroke_width=2.6)
    svg.text(x + 356, y + 208, "连续函数", size=20, fill=C["plum"], weight="700", anchor="middle")
    svg.text(x + 356, y + 234, "C[a, b]（定理 1）", size=17, fill=C["plum"], anchor="middle")

    svg.text(x + 158, y + 196, "单调函数", size=19.5, fill=C["olive"], weight="700", anchor="middle")
    svg.text(x + 158, y + 224, "（定理 3）", size=17, fill=C["olive"], anchor="middle")
    svg.text(x + 158, y + 248, "可有可数个跳跃", size=16.5, fill=C["muted"], anchor="middle")

    svg.text(x + 566, y + 196, "有限个间断点", size=19.5, fill=C["gold"], weight="700", anchor="middle")
    svg.text(x + 566, y + 224, "的有界函数（定理 2）", size=16.5, fill=C["gold"], anchor="middle")
    svg.text(x + 566, y + 248, "改动有限点不改积分", size=16.5, fill=C["muted"], anchor="middle")

    # Right bottom box inside Bounded/outside R[a,b]? Put Unbounded note!
    svg.rect(x + w - 332, y + 154, 290, 184, rx=12, fill=C["card"], stroke=C["border"], stroke_width=1.6)
    svg.text(x + w - 187, y + 186, "可积 vs 有原函数（第 25 讲）", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w - 187, y + 218, "• 跳跃函数：可积，但无原函数", size=17, fill=C["teal"], anchor="middle")
    svg.text(x + w - 187, y + 246, "• 无界导数：有原函数，未必可积", size=17, fill=C["rust"], anchor="middle")
    svg.text(x + w - 187, y + 276, "• 连续函数 C[a,b] 同时保证：", size=17.5, fill=C["plum"], weight="700", anchor="middle")
    svg.text(x + w - 187, y + 306, "  既可积，又有原函数！", size=18, fill=C["plum"], weight="700", anchor="middle")

    svg.footer_notes(
        634,
        [
            "从内向外读：所有连续函数都是可积的；有限间断有界函数与单调函数也全部可积，且两者互不包含（如单调函数可有无穷多个跳跃点）。",
            "Dirichlet 函数处处有界（0 ≤ D(x) ≤ 1），但任何小区间振幅恒为 1，ΣωᵢΔxᵢ = b−a 永不趋于 0，因此落在可积圈外。",
        ],
    )
    return svg.render()


def gen_34_limit_func_exp() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "课堂测验 1 · 极限与连续",
        "填空第 5 题极限函数间断点 与 第四题 e^(αx²) 一致连续性",
        "左图：fₙ(x) = nx/(1+nx²) 逐点收敛到 1/x（x=0 处恒 0）；右图：α>0 陡峭失控 vs α<0 两端归零一致连续",
        "rust",
    )

    # Left: Q1.5 f_n(x) = nx/(1+nx^2) -> f(x) = 1/x (x!=0), 0 (x=0)
    x, y, w, h = svg.card(36, y0, 514, 464, "填空第 5 题：fₙ(x) = nx / (1 + nx²) 逐点极限", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.5,
        2.5,
        -4.5,
        4.5,
        xlabel="x",
        ylabel="y",
        xticks=[(-2, "−2"), (-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(-3, "−3"), (-1, "−1"), (1, "1"), (3, "3")],
    )
    # Limit function 1/x
    p1.curve(lambda t: 1.0 / t, -2.4, -0.23, color=C["rust"], stroke_width=3.2, dash="6,4")
    p1.curve(lambda t: 1.0 / t, 0.23, 2.4, color=C["rust"], stroke_width=3.2, dash="6,4")
    # Sequence functions n = 4, 25, 100
    for n_v, col, sw in [(4, C["teal_bd"], 2.0), (25, C["olive"], 2.4), (100, C["teal"], 2.8)]:
        p1.curve(lambda t, n=n_v: (n * t) / (1 + n * t * t), -2.4, 2.4, samples=300, color=col, stroke_width=sw)
    p1.dot(0, 0, r=5.6, fill=C["rust"])
    p1.label(0.65, 3.6, "极限 f(x)=1/x (x≠0)", size=18, fill=C["rust"])
    p1.label(0.28, -3.5, "x=0 处恒有 fₙ(0)=0", size=18, fill=C["ink"])
    p1.label(-2.35, -1.65, "n=4 → 25 → 100", size=17.5, fill=C["teal"])
    svg.text(x + w / 2, y + 382, "x→0± 时 1/x → ±∞ ⇒ x=0 是无穷间断点（第二类）", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Q4 f(x) = e^(alpha * x^2) for alpha = -0.6, 0, +0.4
    x, y, w, h = svg.card(570, y0, 514, 464, "第四题：f(x) = e^(αx²) 按 α 符号分类", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.6,
        2.6,
        -0.2,
        5.8,
        xlabel="x",
        ylabel="y",
        xticks=[(-2, "−2"), (-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(1, "1"), (3, "3"), (5, "5")],
    )
    # alpha < 0 (e.g. -0.8): Gaussian bell, uniformly continuous
    p2.curve(lambda t: math.exp(-0.8 * t * t), -2.5, 2.5, color=C["olive"], stroke_width=3.2)
    # alpha = 0: y = 1
    p2.hline(1.0, -2.5, 2.5, color=C["teal"], width=2.4, dash="6,4")
    # alpha > 0 (e.g. +0.45): explodes super-exponentially
    p2.curve(lambda t: math.exp(0.45 * t * t), -1.96, 1.96, color=C["rust"], stroke_width=3.2)
    # Highlight x_n = sqrt(3)≈1.732, y_n = sqrt(4)=2.0? Use n=2 -> sqrt(2)=1.414, sqrt(3)=1.732
    xn, yn = math.sqrt(2), math.sqrt(3)
    fn_x, fn_y = math.exp(0.45 * 2), math.exp(0.45 * 3)
    p2.dot(xn, fn_x, r=5.0, fill=C["rust"])
    p2.dot(yn, fn_y, r=5.0, fill=C["rust"])
    svg.line(p2.sx(xn), p2.sy(fn_x), p2.sx(yn), p2.sy(fn_x), stroke=C["gold"], stroke_width=2.0)
    svg.line(p2.sx(yn), p2.sy(fn_x), p2.sx(yn), p2.sy(fn_y), stroke=C["rust"], stroke_width=2.6)
    p2.label(-1.55, 4.6, "α > 0：不一致连续", size=18.5, fill=C["rust"], anchor="middle")
    p2.label(1.9, 3.0, "xₙ=√n, yₙ=√(n+1)", dx=6, size=16.5, fill=C["rust"], anchor="end")
    p2.label(1.85, 1.28, "α = 0（常值 1）", size=17.5, fill=C["teal"], anchor="middle")
    p2.label(-1.8, 0.42, "α < 0：两端→0", size=17.5, fill=C["olive"], anchor="middle")
    svg.text(x + w / 2, y + 382, "√(n+1)−√n → 0 但 e^(α(n+1))−e^(αn) = (eᵅ−1)e^(αn) → +∞", size=17.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：尽管每个 fₙ(x) 都处处连续，但逐点极限函数 f(x) 在 x=0 处撕裂为无穷间断点，体现了极限与连续不可随意交换。",
            "右图：α ≤ 0 时函数一致连续（α < 0 两端归 0，截去远端在闭区间用 Cantor 定理）；α > 0 时选平方差为 1 的点列直接击穿一致连续。",
        ],
        accent=C["rust"],
    )
    return svg.render()


def gen_34_golden_recursion() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "课堂测验 1 · 第五题（全实数初值分类）",
        "递推数列 bₙ₊₁ = 1 + 1/bₙ 的动力系统全景图",
        "左图：b₁ = 1 交错螺旋收敛于黄金分割比 α = (1+√5)/2；右图：全实数初值的三类命运（吸引、排斥、中止）",
        "teal",
    )

    # Left: Cobweb of T(x) = 1 + 1/x starting at b1 = 1
    x, y, w, h = svg.card(36, y0, 540, 464, "正初值 b₁ = 1：奇增偶减螺旋逼近 α ≈ 1.618", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.5,
        2.7,
        -1.5,
        2.7,
        xlabel="bₙ",
        ylabel="bₙ₊₁",
        xticks=[(-1, "−1"), (1, "1"), (1.618, "α"), (2, "2")],
        yticks=[(-0.618, "β"), (1, "1"), (1.618, "α"), (2, "2")],
    )
    T = lambda t: 1.0 + 1.0 / t
    alpha = (1 + math.sqrt(5)) / 2  # 1.6180
    beta = (1 - math.sqrt(5)) / 2  # -0.6180
    p1.curve(lambda t: t, -1.45, 2.6, color=C["muted"], stroke_width=1.8, dash="6,4")
    p1.curve(T, 0.58, 2.6, color=C["teal"], stroke_width=3.0)
    p1.curve(T, -1.45, -0.4, color=C["teal"], stroke_width=2.6, opacity=0.75)
    p1.vline(0, -1.45, 2.65, color=C["rust"], width=1.4, dash="4,4")
    p1.hline(1.0, -1.45, 2.65, color=C["divider"], width=1.2)
    # Cobweb from b1 = 1: 1 -> 2 -> 1.5 -> 1.667 -> 1.6 -> 1.625
    p1.cobweb(T, 1.0, 5, color=C["rust"], width=2.2)
    p1.dot(alpha, alpha, r=5.8, fill=C["olive"])
    p1.dot(beta, beta, r=5.8, fill=C["plum"], hollow=True)
    p1.label(alpha, alpha, "吸引 α≈1.618", dx=-12, dy=-26, size=17.5, fill=C["olive"], anchor="middle")
    p1.label(beta, beta, "排斥 β≈−0.618", dx=14, dy=-14, size=17.5, fill=C["plum"])
    p1.label(1.0, 2.0, "b₂=2", dx=-10, dy=-10, size=17.5, fill=C["rust"], anchor="end")
    p1.label(2.0, 1.5, "b₃=1.5", dx=8, dy=12, size=17.5, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "奇子列 1, 1.5, 1.6… ↗ α；偶子列 2, 1.67, 1.625… ↘ α", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Full real line classification of initial value b1
    x, y, w, h = svg.card(596, y0, 488, 464, "原卷未限初值时：全体实数 b₁ 的命运图谱", title_color=C["plum"], num="②")
    # Number line for b1 from -1.4 to 2.2
    ly = y + 96
    lx, rx = x + 28, x + w - 28
    def bx_map(v: float) -> float:
        return lx + (v - (-1.3)) / (2.2 - (-1.3)) * (rx - lx)

    svg.arrow(lx, ly, rx, ly, color=C["ink"], stroke_width=2.6, head_len=9, head_w=4.0)
    svg.text(rx, ly + 26, "b₁", size=19, fill=C["ink"], weight="700", anchor="end", italic=True)
    # Mark alpha (attracting) and beta (repelling)
    svg.circle(bx_map(alpha), ly, 6.5, fill=C["olive"], stroke=C["card"], stroke_width=1.8)
    svg.text(bx_map(alpha), ly - 16, "α=(1+√5)/2", size=17, fill=C["olive"], weight="700", anchor="middle")
    svg.circle(bx_map(beta), ly, 6.5, fill=C["plum"], stroke=C["card"], stroke_width=1.8)
    svg.text(bx_map(beta), ly - 38, "β=(1−√5)/2", size=17, fill=C["plum"], weight="700", anchor="middle")
    svg.text(bx_map(beta), ly - 16, "常数列", size=16, fill=C["plum"], anchor="middle")

    # Mark forbidden Fibonacci poles: 0, -1, -1/2, -2/3, -3/5 -> accumulate at beta!
    poles = [(0.0, "0"), (-1.0, "−1"), (-0.5, "−1/2"), (-2 / 3, "−2/3"), (-0.6, "…")]
    for pv, pl in poles:
        px = bx_map(pv)
        svg.circle(px, ly, 5.2, fill=C["card"], stroke=C["rust"], stroke_width=2.4)
        if pl in ("0", "−1", "−1/2"):
            svg.text(px, ly + 26, pl, size=17, fill=C["rust"], weight="700", anchor="middle")
    svg.text(bx_map(-0.62), ly + 50, "中断奇点 −Fₖ₋₁/Fₖ 密集聚向 β", size=17.5, fill=C["rust"], weight="700", anchor="middle")

    # Three fate boxes
    fates = [
        ("① 中途到 0 中断（可数个坏初值）", "b₁ ∈ { 0, −1, −1/2, −2/3, −3/5, … = −Fₖ₋₁/Fₖ }", C["rust"], C["rust_bg"]),
        ("② 停在负不动点（仅 1 个点）", "b₁ = β = (1−√5)/2 ⇒ 常数列，极限为 β", C["plum"], C["plum_bg"]),
        ("③ 其余全部实数初值（几乎处处收敛）", "由等比变换 rₙ=(bₙ−α)/(bₙ−β)=(β/α)ⁿ⁻¹r₁ → 0 ⇒ bₙ → α", C["olive"], C["olive_bg"]),
    ]
    for i, (t1, t2, fg, bg) in enumerate(fates):
        ry = y + 170 + i * 74
        svg.rect(x + 12, ry, w - 24, 64, rx=10, fill=bg, stroke=fg, stroke_width=1.5)
        svg.text(x + 24, ry + 26, t1, size=18, fill=fg, weight="700")
        svg.text(x + 24, ry + 52, t2, size=16.5, fill=C["ink"], max_width=w - 44)

    svg.footer_notes(
        652,
        [
            "左图：因 T'(x) = −1/x² < 0，迭代点在 α 两侧左右交替摆动；而在 α 处 |T'(α)| = 1/α² ≈ 0.382 < 1，故为强吸引不动点。",
            "右图：从 0 反向倒推 T⁻¹(y) = 1/(y−1) 精确生成负数比 −Fₖ₋₁/Fₖ，它们全部在有限步内撞到 0 使递推终止。",
        ],
    )
    return svg.render()


def gen_35_stage_recursion_fixed() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "数学分析阶段测试 · 证明第 11–13 题",
        "递推收敛（题 11）、不动点穿越（题 12）与对称差商反例（题 13）",
        "三道压轴证明题的核心几何图景：单调逼近交点、连续必穿对角线、对称割线不能替代可导性",
        "teal",
    )

    cw, gap = 336, 20

    # Panel 1: Q11 x_1 = sqrt(2), x_{n+1} = sqrt(2 + x_n) -> 2
    x, y, w, h = svg.card(36, y0, cw, 464, "题 11：xₙ₊₁ = √(2+xₙ) → 2", title_color=C["teal"])
    p1 = Plot2D(svg, x + 6, y + 6, w - 12, 300, 0, 2.45, 0, 2.45, xlabel="xₙ", ylabel="xₙ₊₁", xticks=[(1.414, "√2"), (2.0, "2")], yticks=[(1.414, "√2"), (2.0, "2")])
    g11 = lambda t: math.sqrt(2.0 + t)
    p1.curve(lambda t: t, 0, 2.35, color=C["muted"], stroke_width=1.8, dash="6,4")
    p1.curve(g11, 0, 2.35, color=C["teal"], stroke_width=3.2)
    p1.cobweb(g11, math.sqrt(2.0), 4, color=C["rust"], width=2.2)
    p1.dot(2.0, 2.0, r=5.4, fill=C["olive"])
    p1.label(2.0, 2.0, "L = 2", dx=-12, dy=-12, size=18.5, fill=C["olive"], anchor="end")
    p1.label(0.8, g11(0.8), "√(2+x)", dx=-6, dy=-12, size=18, fill=C["teal"])
    svg.text(x + w / 2, y + 340, "0 < xₙ < 2 且递增 ⇒ 收敛到 2", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 372, "压缩估计：|xₙ₊₁−2| ≤ ½|xₙ−2|", size=17.5, fill=C["teal"], weight="700", anchor="middle")

    # Panel 2: Q12 f(a) < a, f(b) > b -> fixed point in (a,b)
    x, y, w, h = svg.card(36 + cw + gap, y0, cw, 464, "题 12：f(a)<a, f(b)>b 不动点", title_color=C["olive"])
    p2 = Plot2D(svg, x + 6, y + 6, w - 12, 300, 0.2, 3.8, 0.2, 3.8, xlabel="x", ylabel="y", show_grid=False, show_origin=False)
    p2.curve(lambda t: t, 0.4, 3.6, color=C["muted"], stroke_width=2.0, dash="6,4")
    f12 = lambda t: 0.45 * (t - 0.8) ** 2 + 0.55
    # Check a=0.8 -> f(0.8)=0.55 < 0.8; b=3.3 -> f(3.3)=0.45*6.25+0.55=3.3625 > 3.3! Wait let's make gap larger:
    # f12(t) = 0.55*(t-0.7)^2 + 0.45 -> a=0.8: 0.4555 < 0.8; b=3.2: 0.55*6.25+0.45=3.8875 > 3.2 (a bit above 3.8)
    # Better: a=0.8, b=3.1 -> f(3.1) = 0.55*5.76 + 0.45 = 3.618 > 3.1!
    f12 = lambda t: 0.55 * (t - 0.7) ** 2 + 0.45
    lo, hi = 0.8, 3.1
    for _ in range(40):
        m = (lo + hi) / 2
        if f12(m) - m < 0:
            lo = m
        else:
            hi = m
    xi12 = (lo + hi) / 2
    p2.curve(f12, 0.8, 3.1, color=C["olive"], stroke_width=3.2)
    p2.vline(0.8, 0.2, 0.8, color=C["divider"], width=1.4)
    p2.vline(3.1, 0.2, f12(3.1), color=C["divider"], width=1.4)
    p2.dot(0.8, f12(0.8), r=5.0, fill=C["rust"])
    p2.dot(3.1, f12(3.1), r=5.0, fill=C["teal"])
    p2.dot(xi12, xi12, r=5.8, fill=C["rust"])
    p2.label(0.8, f12(0.8), "g(a)<0", dx=8, dy=12, size=18, fill=C["rust"])
    p2.label(3.1, f12(3.1), "g(b)>0", dx=-10, dy=-8, size=18, fill=C["teal"], anchor="end")
    p2.label(xi12, xi12, "f(ξ)=ξ", dx=-12, dy=-12, size=18.5, fill=C["rust"], anchor="end")
    p2.label(3.4, 3.35, "y=x", size=17.5, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 340, "令 g(x) = f(x) − x，两端异号", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 372, "必在开区间 (a,b) 内穿 y=x", size=17.5, fill=C["olive"], weight="700", anchor="middle")

    # Panel 3: Q13 Symmetric difference quotient vs counterexample |x|
    x, y, w, h = svg.card(36 + 2 * (cw + gap), y0, cw, 464, "题 13：对称差商与反例 |x|", title_color=C["rust"])
    p3 = Plot2D(svg, x + 6, y + 6, w - 12, 300, -1.5, 1.5, -0.25, 1.55, xlabel="x", ylabel="y", xticks=[(-0.9, "−h"), (0.9, "+h")], yticks=[(0.9, "|h|")])
    p3.curve(abs, -1.4, 1.4, color=C["rust"], stroke_width=3.2)
    # Horizontal symmetric secant between (-0.9, 0.9) and (0.9, 0.9)
    svg.line(p3.sx(-0.9), p3.sy(0.9), p3.sx(0.9), p3.sy(0.9), stroke=C["teal"], stroke_width=2.8, dash="6,4")
    p3.dot(-0.9, 0.9, r=5.0, fill=C["teal"])
    p3.dot(0.9, 0.9, r=5.0, fill=C["teal"])
    p3.dot(0, 0, r=5.4, fill=C["rust"])
    p3.label(0, 0.98, "对称割线斜率恒 = 0", size=18, fill=C["teal"], anchor="middle")
    p3.label(0, 0.28, "但原点尖角不可导！", size=18, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 340, "可导 ⇒ 对称差商 → f'(a)", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 372, "✘ 逆命题不成立（看 |x|）", size=17.5, fill=C["rust"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "题 11 与题 12 的共同核心都是“与直线 y = x 的交点”：递推收敛靠单调有界逼近交点，不动点存在靠连续跨越 y = x。",
            "题 13 切忌用洛必达或中值定理（条件仅给单点可导），必须用一阶展开 f(a±h) = f(a) ± f'(a)h + o(h) 直接相减。",
        ],
    )
    return svg.render()


def gen_36_ftc_strip_symmetry() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 25 讲 · 微积分基本定理与对称/周期性质",
        "变上限积分求导的细条面积证明 与 奇偶/周期积分几何图解",
        "左图：面积增量 ΔF 夹在窄条中等于 f(ξ)Δx，令 Δx→0 即得 F'(x)=f(x)；右图：奇抵消、偶加倍、周期平移不变",
        "teal",
    )

    # Left: FTC area strip F(x+dx) - F(x) = f(xi)*dx
    x, y, w, h = svg.card(36, y0, 514, 464, "定理 1 几何证明：F'(x) = (d/dx)∫ₐˣ f(t) dt = f(x)", title_color=C["teal"], num="①")
    p1 = Plot2D(svg, x + 12, y + 8, w - 24, 340, 0.0, 4.4, -0.2, 3.2, xlabel="t", ylabel="y", show_grid=False, show_origin=False)
    f = lambda t: 1.55 + 0.65 * math.sin(1.1 * t) + 0.15 * t
    a_v, xv, dx = 0.5, 2.4, 0.55
    # Shade F(x) from a to x
    p1.shade_between(f, lambda t: 0.0, a_v, xv, fill=C["teal_bg"], opacity=0.72)
    # Shade increment strip from x to x+dx
    p1.shade_between(f, lambda t: 0.0, xv, xv + dx, fill=C["rust_bg"], opacity=0.88)
    # Mean value rectangle f(xi)*dx on [x, x+dx]
    xi_v = xv + dx * 0.52
    svg.rect(p1.sx(xv), p1.sy(f(xi_v)), p1.sx(xv + dx) - p1.sx(xv), p1.sy(0) - p1.sy(f(xi_v)), fill="none", stroke=C["rust"], stroke_width=2.2, dash="5,3", clip=p1.clip)
    p1.curve(f, 0.2, 4.1, color=C["teal"], stroke_width=3.4)
    p1.vline(a_v, 0, f(a_v), color=C["muted"], width=1.6, dash=None)
    p1.vline(xv, 0, f(xv), color=C["teal"], width=2.0, dash=None)
    p1.vline(xv + dx, 0, f(xv + dx), color=C["rust"], width=2.0, dash=None)
    p1.dot(xi_v, f(xi_v), r=5.0, fill=C["rust"])
    p1.label(a_v, 0, "a", dy=22, anchor="middle", size=19, fill=C["ink"])
    p1.label(xv, 0, "x", dy=22, anchor="middle", size=19, fill=C["teal"])
    p1.label(xv + dx, 0, "x+Δx", dx=8, dy=22, anchor="middle", size=18, fill=C["rust"])
    p1.label(1.45, 0.95, "F(x)", size=22, fill=C["teal"], anchor="middle")
    p1.label(xv + dx + 0.12, 1.35, "ΔF = f(ξ)Δx", size=18.5, fill=C["rust"])
    p1.label(xi_v, f(xi_v), "高 f(ξ)", dx=4, dy=-14, size=18, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 382, "ΔF/Δx = f(ξ) → f(x)（连续性保证 ξ→x 时 f(ξ)→f(x)）", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    # Right: Symmetry (Odd = 0, Even = 2x) + Periodic shift invariance
    x, y, w, h = svg.card(570, y0, 514, 464, "定理 5 & 6：对称区间奇偶性 与 周期平移不变", title_color=C["olive"], num="②")
    # Top mini plot: Odd function on [-a, a] canceling out
    p2 = Plot2D(svg, x + 10, y + 4, w - 20, 166, -2.5, 2.5, -1.5, 1.5, xlabel="x", ylabel="y", xticks=[(-2, "−a"), (2, "a")], show_grid=False)
    f_odd = lambda t: 0.9 * math.sin(1.2 * t)
    p2.shade_between(f_odd, lambda t: 0.0, -2.0, 0.0, fill=C["rust_bg"], opacity=0.75)
    p2.shade_between(f_odd, lambda t: 0.0, 0.0, 2.0, fill=C["teal_bg"], opacity=0.75)
    p2.curve(f_odd, -2.2, 2.2, color=C["ink"], stroke_width=2.8)
    p2.label(-1.05, -0.45, "−S", size=19, fill=C["rust"], anchor="middle")
    p2.label(1.05, 0.45, "+S", size=19, fill=C["teal"], anchor="middle")
    p2.label(1.38, 1.15, "奇函数在 [−a,a] 积分为 0", size=17, fill=C["ink"], anchor="middle")

    # Bottom mini plot: Periodic function integral over [0, T] == [a, a+T]
    p3 = Plot2D(svg, x + 10, y + 190, w - 20, 166, -0.2, 6.2, -0.2, 2.2, xlabel="x", ylabel="y", xticks=[(0, "0"), (1.2, "a"), (3.14, "T"), (4.34, "a+T")], show_grid=False, show_origin=False)
    f_per = lambda t: 1.05 + 0.55 * math.sin(2.0 * t)
    T_p = math.pi
    a_s = 1.2
    # Shade [0, a] in rust_bg, [a, T] in teal_bg, [T, a+T] in rust_bg (same shifted block!)
    p3.shade_between(f_per, lambda t: 0.0, 0.0, a_s, fill=C["rust_bg"], opacity=0.8)
    p3.shade_between(f_per, lambda t: 0.0, a_s, T_p, fill=C["teal_bg"], opacity=0.65)
    p3.shade_between(f_per, lambda t: 0.0, T_p, a_s + T_p, fill=C["rust_bg"], opacity=0.8)
    p3.curve(f_per, 0.0, 5.8, color=C["olive"], stroke_width=2.8)
    p3.label(0.6, 0.65, "块 A", size=17, fill=C["rust"], anchor="middle")
    p3.label(2.2, 0.55, "公共块", size=17, fill=C["teal"], anchor="middle")
    p3.label(3.74, 0.65, "块 A'", size=17, fill=C["rust"], anchor="middle")
    p3.label(3.0, 1.9, "周期函数平移剪贴：块 A = 块 A' ⇒ ∫ₐᵃ⁺ᵀ = ∫₀ᵀ", size=17, fill=C["olive"], anchor="middle")
    svg.text(x + w / 2, y + 382, "对称区间先拆奇偶，周期区间总能平移到最顺手的 [0, T]", size=18.5, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：微积分基本定理的核心桥梁——累积面积对右端点的瞬时变化率，恰好等于右端点处曲边高度 f(x)。",
            "右图：周期函数把左端多出来的块 A 剪下平移 T 恰好补齐右端的块 A'，因此任意一个完整周期上的积分值恒相同。",
        ],
    )
    return svg.render()


def gen_38_p_integral_gamma() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 26 讲 · 反常积分与 Γ 函数",
        "两类 p 积分收敛方向对照（例 4.2 / 4.6）与 Γ(p) 函数曲线",
        "无穷远要求衰减快（p > 1 收敛），奇点处要求增长慢（p < 1 收敛）；Γ(p) 把阶乘平滑延拓至正实轴",
        "teal",
    )

    # Left: Comparison of 1/x^p for p = 0.5, 1, 2 on (0, 4]
    x, y, w, h = svg.card(36, y0, 514, 464, "两类 p 积分：p = 1 是分界，收敛方向正好相反", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.1,
        4.4,
        -0.2,
        4.5,
        xlabel="x",
        ylabel="1/xᵖ",
        xticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4")],
        yticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4")],
    )
    p1.vline(1.0, 0, 4.4, color=C["ink"], width=2.0, dash="6,4")
    # p = 0.5: converges on (0,1], diverges on [1,+inf)
    p1.curve(lambda t: t ** (-0.5), 0.055, 4.3, color=C["olive"], stroke_width=3.0)
    # p = 1: diverges on both!
    p1.curve(lambda t: 1.0 / t, 0.23, 4.3, color=C["gold"], stroke_width=2.6, dash="6,4")
    # p = 2: diverges on (0,1], converges on [1,+inf)
    p1.curve(lambda t: t ** (-2.0), 0.48, 4.3, color=C["rust"], stroke_width=3.0)
    p1.dot(1.0, 1.0, r=5.4, fill=C["ink"])
    p1.label(0.62, 3.45, "(0, 1]", size=17.5, fill=C["ink"], anchor="middle")
    p1.label(0.62, 3.02, "p<1 收敛", size=17, fill=C["olive"], anchor="middle")
    p1.label(2.7, 4.15, "区间 [1, +∞)", size=18, fill=C["ink"], anchor="middle")
    p1.label(2.7, 3.75, "p > 1 收敛", size=18, fill=C["rust"], anchor="middle")
    p1.label(4.0, 1.48, "p=1/2（发散）", dx=0, dy=0, size=17.5, fill=C["olive"], anchor="end")
    p1.label(2.35, 2.15, "p=1（发散）", dx=0, dy=0, size=17.5, fill=C["gold"], anchor="start")
    p1.label(2.25, 0.72, "p=2（收敛=1）", dx=0, dy=0, size=17.5, fill=C["rust"], anchor="start")
    svg.text(x + w / 2, y + 382, "混合型 ∫₀⁺∞ dx/xᵖ 对一切 p ∈ R 皆发散（总有一端坏掉）", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    # Right: Gamma(p) function on (0, 4.3]
    x, y, w, h = svg.card(570, y0, 514, 464, "Γ(p) = ∫₀⁺∞ e⁻ˣ xᵖ⁻¹ dx（阶乘的连续延拓）", title_color=C["plum"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.1,
        4.4,
        -0.3,
        7.5,
        xlabel="p",
        ylabel="Γ(p)",
        xticks=[(0.5, "1/2"), (1, "1"), (2, "2"), (3, "3"), (4, "4")],
        yticks=[(1, "1"), (2, "2"), (4, "4"), (6, "6")],
    )
    p2.curve(lambda t: math.gamma(t), 0.145, 4.18, samples=260, color=C["plum"], stroke_width=3.4)
    # Mark exact factorial points + Gamma(1/2) = sqrt(pi)
    pts_g = [
        (0.5, math.sqrt(math.pi), "Γ(1/2)=√π≈1.77", C["teal"], 12, -22, "start"),
        (1.0, 1.0, "(1, 0!)", C["rust"], 6, 22, "start"),
        (2.0, 1.0, "(2, 1!)", C["rust"], 0, -14, "middle"),
        (3.0, 2.0, "(3, 2!)", C["rust"], 10, 6, "start"),
        (4.0, 6.0, "(4, 3!=6)", C["rust"], -12, -8, "end"),
    ]
    for xv, yv, lbl, col, dx, dy, anc in pts_g:
        p2.dot(xv, yv, r=5.4, fill=col)
        p2.label(xv, yv, lbl, dx=dx, dy=dy, size=17.5, fill=col, anchor=anc)
    p2.label(0.65, 6.2, "p→0⁺ 时 Γ(p) > 1/(ep) → +∞", size=17.5, fill=C["plum"])
    svg.text(x + w / 2, y + 382, "递推 Γ(p+1) = p·Γ(p)；特值 Γ(n+1) = n!、Γ(1/2) = √π", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：三条曲线在 (1,1) 交叉后上下易位——在 (0,1) 上 1/√x 最低故面积有限（=2），在 [1,+∞) 上 1/x² 最低故面积有限（=1）。",
            "右图：Γ(p) 在 p ∈ (1,2) 内达到极小值（≈0.8856），随后呈超指数增长，准确穿过所有整数阶乘点 (n+1, n!)。",
        ],
    )
    return svg.render()


PART3_GENERATORS = {
    "31-quiz-floor-sinx-and-sine-iter.svg": gen_31_floor_sinx_sine_iter,
    "31-quiz-sqrt-uniform-cont.svg": gen_31_sqrt_uniform_cont,
    "33-integrable-classes-venn.svg": gen_33_integrable_venn,
    "34-quiz01-limit-func-and-exp.svg": gen_34_limit_func_exp,
    "34-quiz01-golden-recursion.svg": gen_34_golden_recursion,
    "35-stage-recursion-and-fixed-point.svg": gen_35_stage_recursion_fixed,
    "36-ftc-area-strip-and-symmetry.svg": gen_36_ftc_strip_symmetry,
    "38-p-integral-and-gamma.svg": gen_38_p_integral_gamma,
}

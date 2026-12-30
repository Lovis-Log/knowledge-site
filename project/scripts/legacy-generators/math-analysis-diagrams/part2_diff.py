"""Part 2 SVG generators: Lectures 11–23 (Derivatives, Differentials, Taylor, Extrema, Convexity, Optimization, Newton, Indefinite Integrals)."""

from __future__ import annotations

import math
from svg_core import C, Plot2D, SvgCanvas, fmt


def gen_11_secant_parabola() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 11 讲 · 导数的几何意义",
        "切线与法线及抛物线光学反射性质（例 3）",
        "左图：切线斜率 k = f'(x₀) 与法线斜率 −1/k 互相垂直；右图：|TF| = |PF| = x₀ + p/2 证入射角等于反射角",
        "teal",
    )

    # Left: Tangent & Normal
    x, y, w, h = svg.card(36, y0, 514, 464, "切线、法线与左右导数不可导对照", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.4,
        3.6,
        -0.4,
        3.6,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "1"), (2, "2"), (3, "3")],
        yticks=[(1, "1"), (2, "2"), (3, "3")],
    )
    f = lambda t: 0.32 * t * t + 0.55
    x0 = 1.6
    y_0 = f(x0)
    k = 0.64 * x0  # 1.024
    p1.curve(f, 0.0, 3.1, color=C["teal"], stroke_width=3.2)
    p1.curve(lambda t: y_0 + k * (t - x0), 0.1, 3.3, color=C["rust"], stroke_width=2.8)
    p1.curve(lambda t: y_0 - (1.0 / k) * (t - x0), 0.2, 3.1, color=C["olive"], stroke_width=2.6, dash="6,4")
    # Right-angle marker at P (small rotated square in screen coordinates)
    px0, py0 = p1.pt(x0, y_0)
    px1, py1 = p1.pt(x0 + 0.4, y_0 + k * 0.4)
    dx_t, dy_t = px1 - px0, py1 - py0
    lt = math.hypot(dx_t, dy_t)
    ux, uy = dx_t / lt * 12, dy_t / lt * 12
    # Normal vector perpendicular in screen coords
    nx, ny = -uy, ux
    svg.polyline(
        [(px0 + ux, py0 + uy), (px0 + ux + nx, py0 + uy + ny), (px0 + nx, py0 + ny)],
        stroke=C["ink"],
        stroke_width=1.8,
        clip=p1.clip,
    )
    p1.dot(x0, y_0, r=5.4, fill=C["rust"])
    p1.vline(x0, 0, y_0, color=C["muted"], width=1.4)
    p1.label(x0, 0, "x₀", dy=22, anchor="middle", size=19, fill=C["ink"])
    p1.label(2.75, y_0 + k * (2.75 - x0), "切线 k=f'(x₀)", dx=-8, dy=-12, size=18, fill=C["rust"], anchor="end")
    p1.label(0.85, y_0 - (1.0 / k) * (0.85 - x0), "法线 −1/f'(x₀)", dx=8, dy=-8, size=18, fill=C["olive"])
    svg.text(x + w / 2, y + 382, "切线与法线斜率之积 = −1（f'(x₀) ≠ 0）", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Parabola y^2 = 2px optical reflection (p = 1.6, F=(0.8, 0), P=(1.8, sqrt(5.76)=2.4), T=(-1.8, 0))
    x, y, w, h = svg.card(570, y0, 514, 464, "例 3：抛物线 y² = 2px 的焦点反射性质", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.4,
        3.8,
        -2.8,
        3.2,
        xlabel="x",
        ylabel="y",
        xticks=[(-1.8, "−x₀"), (0.8, "p/2"), (1.8, "x₀")],
        yticks=[(2.4, "y₀")],
    )
    p_param = 1.6
    xf = p_param / 2.0  # 0.8
    xp, yp = 1.8, math.sqrt(2 * p_param * 1.8)  # (1.8, 2.4)
    xt = -xp  # -1.8
    # Parabola x = y^2 / (2p)
    p2.parametric(lambda t: t * t / (2 * p_param), lambda t: t, -2.7, 2.9, color=C["teal"], stroke_width=3.2)
    # Tangent line: y*yp = p*(x + xp) => y = (p/yp)*(x + xp)
    k_par = p_param / yp
    p2.curve(lambda t: k_par * (t - xt), -2.2, 3.2, color=C["rust"], stroke_width=2.6)
    # Incoming parallel ray from right (x=3.6 -> P(1.8, 2.4))
    svg.arrow(p2.sx(3.6), p2.sy(yp), p2.sx(xp + 0.08), p2.sy(yp), color=C["gold"], stroke_width=3.0, head_len=10, head_w=4.4, clip=p2.clip)
    # Reflected ray from P to F(0.8, 0)
    svg.arrow(p2.sx(xp), p2.sy(yp), p2.sx(xf + 0.05), p2.sy(0.12), color=C["olive"], stroke_width=3.0, head_len=10, head_w=4.4, clip=p2.clip)
    # Highlight isosceles segment TF
    svg.line(p2.sx(xt), p2.sy(0), p2.sx(xf), p2.sy(0), stroke=C["plum"], stroke_width=4.0, clip=p2.clip)
    p2.dot(xt, 0, r=5.2, fill=C["plum"])
    p2.dot(xf, 0, r=5.6, fill=C["olive"])
    p2.dot(xp, yp, r=5.6, fill=C["rust"])
    p2.label(xt, 0, "T(−x₀,0)", dx=0, dy=-14, size=18, fill=C["plum"], anchor="middle")
    p2.label(xf, 0, "F(p/2,0)", dx=4, dy=-16, size=18, fill=C["olive"])
    p2.label(xp, yp, "P(x₀,y₀)", dx=-10, dy=-12, size=18, fill=C["rust"], anchor="end")
    p2.label(2.9, yp, "平行入射光", dy=-12, size=18, fill=C["gold"], anchor="middle")
    p2.label(1.4, 1.15, "|PF|=x₀+p/2", dx=10, size=17.5, fill=C["olive"])
    p2.label(-0.9, -0.58, "|TF|=x₀+p/2", size=17.5, fill=C["plum"], anchor="middle")
    svg.text(x + w / 2, y + 382, "|TF| = |PF| ⇒ ∠FTP = ∠TPF ⇒ 入射角 = 反射角", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：用单位像素正交核对切线与法线的垂直关系；分段函数如例 1 必须先核对连续再比较左右导数。",
            "右图：由切线方程 yy₀ = p(x+x₀) 令 y=0 得 T(−x₀,0)，等腰 △TFP 直接导出平行光经抛物面反射必汇于焦点 F。",
        ],
    )
    return svg.render()


def gen_11_inverse_chain() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 11 讲 · 反函数与复合函数求导",
        "反函数斜率互为倒数与链式法则的微元倍乘链",
        "左图：关于 y = x 对称翻转，Δx 与 Δy 角色互换；右图：链式法则把逐层变化率相乘",
        "teal",
    )

    # Left: Inverse function derivative (e^x and ln x)
    x, y, w, h = svg.card(36, y0, 514, 464, "定理 4：反函数求导 (f⁻¹)'(y₀) = 1 / f'(x₀)", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.8,
        3.6,
        -0.8,
        3.6,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "1"), (2, "2"), (3, "3")],
        yticks=[(1, "1"), (2, "2"), (3, "3")],
    )
    p1.curve(lambda t: t, -0.7, 3.5, color=C["muted"], stroke_width=1.8, dash="6,4")
    # f(x) = 0.5*x^2 + 0.35 on [0, 2.5], inverse g(y) = sqrt(2*(y-0.35))
    f = lambda t: 0.45 * t * t + 0.35
    finv = lambda t: math.sqrt((t - 0.35) / 0.45)
    p1.curve(f, 0.0, 2.65, color=C["teal"], stroke_width=3.2)
    p1.curve(finv, 0.35, 3.5, color=C["rust"], stroke_width=3.2)
    x0 = 1.6
    y_0 = f(x0)  # 1.502
    k = 0.9 * x0  # 1.44
    # Tangent to f at (x0, y_0)
    p1.curve(lambda t: y_0 + k * (t - x0), x0 - 0.7, x0 + 0.75, color=C["teal"], stroke_width=2.2, dash="5,3")
    # Tangent to finv at (y_0, x0) with slope 1/k
    p1.curve(lambda t: x0 + (1.0 / k) * (t - y_0), y_0 - 0.8, y_0 + 1.1, color=C["rust"], stroke_width=2.2, dash="5,3")
    # Symmetry chord connecting (x0, y_0) and (y_0, x0)
    svg.line(p1.sx(x0), p1.sy(y_0), p1.sx(y_0), p1.sy(x0), stroke=C["gold"], stroke_width=1.6, dash="4,3")
    # Let's pick x0=2.0 -> y0=2.15? Too close to y=x! Pick x0=1.9 -> y0=0.45*3.61+0.35=1.97 (close!).
    # Better: use f(x) = e^(0.65 x) - 0.2? Let's check x0=1.2 -> f(1.2)=1.98, mirror=(1.98, 1.2) well separated!
    # Wait we already drew f above — let's check separation for f(x)=0.45x^2+0.35 at x0=1.6: y0=1.502, almost on y=x!
    # Let's NOT use that; rewrite cleanly with f(x)=exp(0.6*x) (at x0=1.6, y0=2.612, well separated from y=x!).
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 11 讲 · 反函数与复合函数求导",
        "反函数斜率互为倒数与链式法则的微元倍乘链",
        "左图：关于 y = x 对称翻转，Δx 与 Δy 角色互换；右图：链式法则把逐层变化率相乘",
        "teal",
    )
    x, y, w, h = svg.card(36, y0, 514, 464, "定理 4：反函数求导 (f⁻¹)'(y₀) = 1 / f'(x₀)", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.6,
        3.6,
        -0.6,
        3.6,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "1"), (2, "2"), (3, "3")],
        yticks=[(1, "1"), (2, "2"), (3, "3")],
    )
    p1.curve(lambda t: t, -0.5, 3.5, color=C["muted"], stroke_width=1.8, dash="6,4")
    p1.curve(lambda t: math.exp(0.65 * t), -0.5, 1.95, color=C["teal"], stroke_width=3.2)
    p1.curve(lambda t: math.log(t) / 0.65, 0.55, 3.5, color=C["rust"], stroke_width=3.2)
    x0 = 1.4
    y_0 = math.exp(0.65 * x0)  # 2.484
    k = 0.65 * y_0  # 1.615
    p1.curve(lambda t: y_0 + k * (t - x0), x0 - 0.65, x0 + 0.6, color=C["teal"], stroke_width=2.2, dash="5,3")
    p1.curve(lambda t: x0 + (1.0 / k) * (t - y_0), y_0 - 0.9, y_0 + 0.9, color=C["rust"], stroke_width=2.2, dash="5,3")
    svg.line(p1.sx(x0), p1.sy(y_0), p1.sx(y_0), p1.sy(x0), stroke=C["gold"], stroke_width=1.8, dash="4,3")
    p1.dot(x0, y_0, r=5.4, fill=C["teal"])
    p1.dot(y_0, x0, r=5.4, fill=C["rust"])
    p1.label(x0, y_0, "P(x₀, y₀) 斜率 k", dx=-10, dy=-12, size=18, fill=C["teal"], anchor="end")
    p1.label(y_0, x0, "Q(y₀, x₀) 斜率 1/k", dx=-4, dy=26, size=18, fill=C["rust"], anchor="middle")
    p1.label(3.35, 3.35, "y = x", dx=-8, dy=-10, size=18, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "对称翻转互换横纵增量：Δx/Δy = 1 / (Δy/Δx)", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Chain rule pipeline + Example 11
    x, y, w, h = svg.card(570, y0, 514, 464, "定理 5：链式法则（逐层放大倍乘）", title_color=C["olive"], num="②")
    # General diagram: x -> u=g(x) -> y=f(u)
    bx_list = [(x + 20, "自变量 x", "微元 Δx", C["slate"], C["slate_bg"]), (x + 178, "中间量 u=g(x)", "Δu ≈ g'(x₀)Δx", C["teal"], C["teal_bg"]), (x + 336, "输出 y=f(u)", "Δy ≈ f'(u₀)Δu", C["olive"], C["olive_bg"])]
    for bx, t1, t2, fg, bg in bx_list:
        svg.rect(bx, y + 26, 126, 78, rx=12, fill=bg, stroke=fg, stroke_width=1.8)
        svg.text(bx + 63, y + 58, t1, size=17.5, fill=fg, weight="700", anchor="middle")
        svg.text(bx + 63, y + 88, t2, size=16.5, fill=C["ink"], anchor="middle")
    svg.arrow(x + 148, y + 65, x + 175, y + 65, color=C["ink"], stroke_width=2.4, head_len=8, head_w=4.0)
    svg.arrow(x + 306, y + 65, x + 333, y + 65, color=C["ink"], stroke_width=2.4, head_len=8, head_w=4.0)
    svg.text(x + 162, y + 48, "×g'", size=16.5, fill=C["teal"], weight="700", anchor="middle")
    svg.text(x + 320, y + 48, "×f'", size=16.5, fill=C["olive"], weight="700", anchor="middle")

    # Curved total arrow below
    svg.path(f"M {fmt(x + 83)} {fmt(y + 110)} Q {fmt(x + 240)} {fmt(y + 156)} {fmt(x + 392)} {fmt(y + 110)}", stroke=C["rust"], stroke_width=2.4)
    svg.text(x + 240, y + 152, "总变化率：dy/dx = f'(u₀) · g'(x₀)", size=20, fill=C["rust"], weight="700", anchor="middle")

    # Worked breakdown: Example 11 y = e^{sqrt(1 + cos x)}
    svg.rect(x + 14, y + 178, w - 28, 174, rx=12, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 208, "例 11 剥洋葱拆解：y = e^(√(1 + cos x))", size=20, fill=C["gold"], weight="700")
    steps = [
        ("第 1 层（外）", "y = eᵘ", "dy/du = eᵘ"),
        ("第 2 层（中）", "u = √v", "du/dv = 1 / (2√v)"),
        ("第 3 层（内）", "v = 1 + cos x", "dv/dx = −sin x"),
    ]
    for i, (s1, s2, s3) in enumerate(steps):
        ry = y + 242 + i * 36
        svg.text(x + 30, ry, s1, size=18, fill=C["muted"], weight="700")
        svg.text(x + 162, ry, s2, size=18.5, fill=C["ink"], math_font=True)
        svg.text(x + 292, ry, s3, size=18.5, fill=C["teal"], weight="700", math_font=True)
    svg.text(x + w / 2, y + 382, "三层导数连乘即得 y' = −sin x · e^√(1+cos x) / (2√(1+cos x))", size=17.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：反函数求导要求 f'(x₀) ≠ 0，否则切线水平翻转后变为竖直切线，反函数在该点不可导。",
            "右图：复合函数求导从最外层向内层逐层求导再相乘，绝不能漏掉最内层的导数因子（如 −sin x）。",
        ],
    )
    return svg.render()


def gen_12_delta_y_vs_dy() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 12 讲 · 导数和微分",
        "以直代曲：真实增量 Δy、线性主部 dy 与高阶余项 o(Δx)",
        "在 x₀ 附近用切线增量 dy = f'(x₀)Δx 近似 Δy，误差 Δy − dy = o(Δx) 随 Δx→0 更快归零",
        "teal",
    )

    # Left: Exact geometry of y = x^2 at x0 = 1, dx = 0.7
    x, y, w, h = svg.card(36, y0, 560, 464, "几何剖解：y = x² 在 x₀ = 1 处（例 1）", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0.3,
        2.35,
        0.0,
        3.8,
        xlabel="x",
        ylabel="y",
        xticks=[(1.0, "x₀=1"), (1.7, "x₀+Δx")],
        yticks=[(1.0, "1"), (2.4, "2.4"), (2.89, "2.89")],
        show_origin=False,
    )
    f = lambda t: t * t
    x0, dx = 1.0, 0.7
    y_0 = f(x0)  # 1.0
    k = 2.0 * x0  # 2.0
    y_tan = y_0 + k * dx  # 2.4
    y_act = f(x0 + dx)  # 2.89
    p1.curve(f, 0.35, 1.95, color=C["teal"], stroke_width=3.2)
    p1.curve(lambda t: y_0 + k * (t - x0), 0.55, 2.2, color=C["rust"], stroke_width=2.6)
    # Horizontal & vertical guide lines
    p1.hline(y_0, 1.0, x0 + dx, color=C["muted"], width=1.6)
    p1.vline(x0, 0, y_0, color=C["muted"], width=1.4)
    p1.vline(x0 + dx, 0, y_act, color=C["muted"], width=1.4)
    # Brace / segments for dy and o(dx)
    px_r = p1.sx(x0 + dx)
    svg.line(px_r + 10, p1.sy(y_0), px_r + 10, p1.sy(y_tan), stroke=C["olive"], stroke_width=5.0)
    svg.line(px_r + 10, p1.sy(y_tan), px_r + 10, p1.sy(y_act), stroke=C["rust"], stroke_width=5.0)
    svg.line(px_r + 28, p1.sy(y_0), px_r + 28, p1.sy(y_act), stroke=C["teal"], stroke_width=3.2, dash="5,3")
    p1.dot(x0, y_0, r=5.4, fill=C["teal"])
    p1.dot(x0 + dx, y_tan, r=5.0, fill=C["olive"])
    p1.dot(x0 + dx, y_act, r=5.4, fill=C["rust"])
    p1.label(1.35, y_0 - 0.16, "Δx = dx", anchor="middle", size=19, fill=C["ink"])
    p1.label(x0 + dx, (y_0 + y_tan) / 2, "dy = 2x₀Δx", dx=22, dy=4, size=18.5, fill=C["olive"])
    p1.label(x0 + dx, (y_tan + y_act) / 2, "o(Δx) = (Δx)²", dx=22, dy=4, size=18.5, fill=C["rust"])
    p1.label(1.86, 3.32, "y = x²", size=20, fill=C["teal"])
    p1.label(2.05, 3.1, "切线", dx=4, dy=12, size=19, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "Δy = 2x₀Δx + (Δx)² = dy + o(Δx)（可微 ⇔ 可导）", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Linear approximation Example 3 sin(30 deg 5')
    x, y, w, h = svg.card(616, y0, 468, 464, "例 3：线性近似算 sin 30°5'", title_color=C["olive"], num="②")
    svg.rect(x + 14, y + 14, w - 28, 96, rx=12, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 46, "① 先化弧度（导数公式要求弧度制）", size=19, fill=C["teal"], weight="700")
    svg.text(x + 28, y + 78, "x₀ = π/6，  Δx = 5' = π/2160 ≈ 0.0014544", size=18.5, fill=C["ink"], math_font=True)

    svg.rect(x + 14, y + 126, w - 28, 118, rx=12, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 158, "② 用切线 f(x₀) + f'(x₀)Δx 代替曲线", size=19, fill=C["olive"], weight="700")
    svg.text(x + 28, y + 190, "sin(π/6 + Δx) ≈ sin(π/6) + cos(π/6)·Δx", size=18.5, fill=C["ink"], math_font=True)
    svg.text(x + 28, y + 224, "= 0.5 + (√3/2)×0.0014544 ≈ 0.5012596", size=18.5, fill=C["olive"], weight="700", math_font=True)

    svg.rect(x + 14, y + 260, w - 28, 122, rx=12, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 292, "③ 精度核算（真值 vs 切线近似）", size=19, fill=C["gold"], weight="700")
    svg.text(x + 28, y + 324, "近似值：0.5012596  ｜  真值：0.5012591…", size=18, fill=C["ink"])
    svg.text(x + 28, y + 356, "误差约 5×10⁻⁷ ≈ ½ sin(π/6)(Δx)²（二阶小量）", size=18, fill=C["rust"], weight="700")

    svg.footer_notes(
        652,
        [
            "左图：绿色段是切线升高量 dy，红色段是曲线偏离切线的二阶误差 (Δx)²；Δx 缩为 1/10 时，dy 缩为 1/10 而误差缩为 1/100。",
            "右图：因为 Δx ≈ 1.45×10⁻³ 很小，一阶线性近似已经准确到小数点后第六位。",
        ],
    )
    return svg.render()


def gen_12_nondiff_taxonomy() -> str:
    svg = SvgCanvas(1120, 860)
    y0 = svg.header(
        "第 12 讲 · 连续、可导与导函数连续辨析",
        "四类经典反例：从连续不可导到“可导但导函数振荡间断”",
        "彻底区分左右导数 f'±(0) 与导函数单侧极限 f'(0±)，看清四条曲线在原点的局部形态",
        "plum",
    )

    specs = [
        (36, y0, "① 尖角：y = |x|", "f'₋(0)=−1 ≠ f'₊(0)=1（不可导）", C["rust"]),
        (570, y0, "② 竖直切线：y = x^(2/3)（例 2）", "f'₋(0)=−∞, f'₊(0)=+∞（不可微）", C["gold"]),
        (36, y0 + 256, "③ 振荡不可导：y = x·sin(1/x)", "差商 = sin(1/Δx) 振荡无极限", C["plum"]),
        (570, y0 + 256, "④ 可导但 f' 间断：y = x²·sin(1/x)", "f'(0)=0，但 f'(x) 在 0 振荡无极限", C["teal"]),
    ]

    for idx, (cx, cy, title, sub, col) in enumerate(specs):
        x, y, w, h = svg.card(cx, cy, 514, 240, title, title_color=col)
        p = Plot2D(svg, x + 8, y + 2, w - 16, 134, -1.2 if idx < 2 else -0.5, 1.2 if idx < 2 else 0.5, -0.2 if idx < 2 else -0.45, 1.25 if idx < 2 else 0.45, xlabel="x", ylabel="y", show_grid=False)
        if idx == 0:
            p.curve(abs, -1.15, 1.15, color=col, stroke_width=3.2)
            p.dot(0, 0, r=5.0, fill=col)
            p.label(-0.65, 0.85, "斜率 −1", size=18, fill=col, anchor="middle")
            p.label(0.65, 0.85, "斜率 +1", size=18, fill=col, anchor="middle")
        elif idx == 1:
            p.curve(lambda t: abs(t) ** (2 / 3), -1.15, 1.15, samples=300, color=col, stroke_width=3.2)
            p.vline(0, -0.1, 1.15, color=C["rust"], width=1.8, dash="4,4")
            p.dot(0, 0, r=5.0, fill=col)
            p.label(0.45, 0.92, "原点切线竖直（y 轴）", size=18, fill=C["rust"])
        elif idx == 2:
            p.curve(abs, -0.48, 0.48, color=C["muted"], stroke_width=1.4, dash="5,4")
            p.curve(lambda t: -abs(t), -0.48, 0.48, color=C["muted"], stroke_width=1.4, dash="5,4")
            for side in (-1, 1):
                pts = []
                for i in range(380):
                    u = 1 / 0.48 + (50 - 1 / 0.48) * i / 379
                    xv = side / u
                    pts.append(p.pt(xv, xv * math.sin(u)))
                svg.polyline(pts, stroke=col, stroke_width=2.0, clip=p.clip)
            p.dot(0, 0, r=4.6, fill=col)
            p.label(0.28, 0.31, "±|x| 包络", size=17.5, fill=C["muted"])
        else:
            p.curve(lambda t: t * t, -0.48, 0.48, color=C["olive"], stroke_width=1.8, dash="5,4")
            p.curve(lambda t: -t * t, -0.48, 0.48, color=C["olive"], stroke_width=1.8, dash="5,4")
            for side in (-1, 1):
                pts = []
                for i in range(380):
                    u = 1 / 0.48 + (55 - 1 / 0.48) * i / 379
                    xv = side / u
                    pts.append(p.pt(xv, xv * xv * math.sin(u)))
                svg.polyline(pts, stroke=col, stroke_width=2.2, clip=p.clip)
            p.dot(0, 0, r=4.8, fill=col)
            p.label(0.32, 0.25, "±x² 压扁 ⇒ 水平切线 f'(0)=0", size=17, fill=C["olive"], anchor="middle")
        svg.text(x + w / 2, y + 162, sub, size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        686,
        [
            "四条曲线在 x=0 全部连续；前三条不可导分别因为“左右斜率不等”“斜率趋于无穷”“差商持续振荡”。",
            "图 ④ 极其重要：抛物线包络 ±x² 把原点压平，故 f'₊(0)=f'₋(0)=0 存在；但 f'(x)=2x sin(1/x)−cos(1/x) 在 0 处无极限。",
        ],
        accent=C["plum"],
    )
    return svg.render()


def gen_13_cycloid_cardioid() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 13 讲 · 参数方程与极坐标求导",
        "旋轮线（例 4）与心脏线（例 6）的切线斜率及尖点位置",
        "参数与极坐标求导在分母 φ'(t) = 0 或 x'(θ) = 0 处会出现竖直切线或尖点，必须单独考察",
        "teal",
    )

    # Left: Cycloid x = t - sin t, y = 1 - cos t
    x, y, w, h = svg.card(36, y0, 514, 464, "例 4：旋轮线 dy/dx = cot(t/2)", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.5,
        6.8,
        -0.4,
        2.8,
        xlabel="x",
        ylabel="y",
        xticks=[(math.pi, "π"), (2 * math.pi, "2π")],
        yticks=[(1, "1"), (2, "2")],
    )
    fx = lambda t: t - math.sin(t)
    fy = lambda t: 1.0 - math.cos(t)
    p1.parametric(fx, fy, 0, 2 * math.pi, samples=260, color=C["teal"], stroke_width=3.4)
    # Tangents at t = pi/2 (slope 1), t = pi (slope 0), t = 3pi/2 (slope -1)
    for tv, lbl, dx_l, dy_l, col in [
        (math.pi / 2, "t=π/2，k=1", -8, -14, C["olive"]),
        (math.pi, "t=π，k=0（顶）", 0, -18, C["rust"]),
        (3 * math.pi / 2, "t=3π/2，k=−1", 8, -14, C["plum"]),
    ]:
        xp, yp = fx(tv), fy(tv)
        k = 1.0 / math.tan(tv / 2)
        p1.curve(lambda u, xp=xp, yp=yp, k=k: yp + k * (u - xp), xp - 0.75, xp + 0.75, color=col, stroke_width=2.2, dash="5,3")
        p1.dot(xp, yp, r=5.0, fill=col)
        p1.label(xp, yp, lbl, dx=dx_l, dy=dy_l, size=17.5, fill=col, anchor="middle")
    # Cusps at t=0 and t=2pi
    p1.dot(0, 0, r=5.5, fill=C["rust"])
    p1.dot(2 * math.pi, 0, r=5.5, fill=C["rust"])
    p1.label(0.15, 0.28, "尖点 t=0", size=17, fill=C["rust"])
    p1.label(2 * math.pi - 0.15, 0.28, "尖点 t=2π", size=17, fill=C["rust"], anchor="end")
    svg.text(x + w / 2, y + 382, "x=t−sin t, y=1−cos t；t=0, 2π 处 x'=0 为竖直尖点", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Cardioid r = a(1 + cos theta) (a = 1)
    x, y, w, h = svg.card(570, y0, 514, 464, "例 6：心脏线 r = a(1 + cos θ)", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.35,
        2.35,
        -1.55,
        1.55,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "a"), (2, "2a")],
        yticks=[(-1, "−a"), (1, "a")],
    )
    cx = lambda th: (1 + math.cos(th)) * math.cos(th)
    cy = lambda th: (1 + math.cos(th)) * math.sin(th)
    p2.parametric(cx, cy, 0, 2 * math.pi, samples=320, color=C["rust"], stroke_width=3.4)
    # Vertical tangents at theta = 0 (x=2), 2pi/3 (x=-0.25, y=sqrt(3)/4), 4pi/3 (x=-0.25, y=-sqrt(3)/4)
    for th, lbl, dx_l, dy_l in [
        (0, "θ=0 竖直切线", -12, -16),
        (2 * math.pi / 3, "θ=2π/3 竖直", -8, -14),
        (4 * math.pi / 3, "θ=4π/3 竖直", -8, 22),
    ]:
        xp, yp = cx(th), cy(th)
        p2.vline(xp, yp - 0.45, yp + 0.45, color=C["teal"], width=2.0, dash="5,3")
        p2.dot(xp, yp, r=4.8, fill=C["teal"])
        p2.label(xp, yp, lbl, dx=dx_l, dy=dy_l, size=17, fill=C["teal"], anchor="end")
    # Horizontal tangents at theta = pi/3 and 5pi/3
    for th in [math.pi / 3, 5 * math.pi / 3]:
        xp, yp = cx(th), cy(th)
        p2.hline(yp, xp - 0.5, xp + 0.5, color=C["olive"], width=1.8, dash="5,3")
        p2.dot(xp, yp, r=4.6, fill=C["olive"])
    p2.label(cx(math.pi / 3), cy(math.pi / 3), "θ=π/3 水平切线", dx=8, dy=-12, size=17, fill=C["olive"])
    p2.dot(0, 0, r=5.4, fill=C["plum"])
    p2.label(0.06, 0.0, "尖点 θ=π", dx=8, dy=6, size=17.5, fill=C["plum"])
    svg.text(x + w / 2, y + 382, "极坐标必须先化参数式 x=r cos θ, y=r sin θ 再求 dy/dx", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：旋轮线在半程 t=π 达到最高点 y=2（水平切线），在首尾 t=0, 2π 落回 x 轴形成尖点。",
            "右图：心脏线在 θ=0, 2π/3, 4π/3 处 x'(θ)=0 出现三条竖直切线，在 θ=π 处 x'=y'=0 出现尖点。",
        ],
    )
    return svg.render()


def gen_13_related_rates_cone() -> str:
    svg = SvgCanvas(1120, 800)
    y0 = svg.header(
        "第 13 讲 · 相关变化率",
        "例 7：圆锥形容器注水的水面上升速度",
        "利用相似三角形把水面半径 r 表示为水位 y 的函数，再对时间 t 求导求出 dy/dt",
        "olive",
    )

    # Left: Upright cone cross-section (base radius R at bottom, vertex at top, height h — matches text:
    # V = pi*R^2*h/3 - pi*r^2*(h-y)/3, r/R = (h-y)/h!)
    x, y, w, h = svg.card(36, y0, 520, 446, "正圆锥容器纵剖面与相似三角形", title_color=C["teal"], num="①")
    cx = x + w * 0.46
    top_y = y + 34
    bot_y = y + 334
    half_R = 148.0
    # Water level at y = h/2 (midway)
    mid_y = (top_y + bot_y) / 2.0
    half_r = half_R * 0.5
    # Water trapezoid fill
    svg.polygon(
        [(cx - half_R, bot_y), (cx + half_R, bot_y), (cx + half_r, mid_y), (cx - half_r, mid_y)],
        fill=C["teal_bg"],
        stroke=C["teal"],
        stroke_width=2.2,
    )
    # Thin water slice dy just above mid_y
    dy_px = 14
    r_up = half_R * ((mid_y - dy_px - top_y) / (bot_y - top_y))
    svg.polygon(
        [(cx - half_r, mid_y), (cx + half_r, mid_y), (cx + r_up, mid_y - dy_px), (cx - r_up, mid_y - dy_px)],
        fill=C["gold_bg"],
        stroke=C["gold"],
        stroke_width=1.8,
    )
    # Full cone outline
    svg.polygon([(cx, top_y), (cx - half_R, bot_y), (cx + half_R, bot_y)], fill="none", stroke=C["ink"], stroke_width=2.8)
    # Center axis
    svg.line(cx, top_y - 10, cx, bot_y + 12, stroke=C["muted"], stroke_width=1.6, dash="5,4")
    # Dimension markers
    # r and R
    svg.arrow(cx, mid_y, cx + half_r, mid_y, color=C["rust"], stroke_width=2.6, head_len=8, head_w=4.0)
    svg.text(cx + half_r / 2, mid_y - 10, "r", size=20, fill=C["rust"], weight="700", anchor="middle", italic=True)
    svg.arrow(cx, bot_y, cx + half_R, bot_y, color=C["ink"], stroke_width=2.6, head_len=8, head_w=4.0)
    svg.text(cx + half_R / 2, bot_y + 24, "底半径 R", size=19, fill=C["ink"], weight="700", anchor="middle")
    # Heights h-y and y on the right
    rx = cx + half_R + 24
    svg.line(rx, top_y, rx, bot_y, stroke=C["muted"], stroke_width=1.8)
    svg.line(rx - 6, top_y, rx + 6, top_y, stroke=C["muted"], stroke_width=1.8)
    svg.line(rx - 6, mid_y, rx + 6, mid_y, stroke=C["teal"], stroke_width=1.8)
    svg.line(rx - 6, bot_y, rx + 6, bot_y, stroke=C["muted"], stroke_width=1.8)
    svg.text(rx + 12, (top_y + mid_y) / 2 + 6, "h − y", size=19, fill=C["muted"], weight="700")
    svg.text(rx + 12, (mid_y + bot_y) / 2 + 6, "水位 y", size=19, fill=C["teal"], weight="700")
    # Thin slice label
    svg.text(cx - half_r - 12, mid_y - 4, "薄层 dy", size=18, fill=C["gold"], weight="700", anchor="end")
    # Inflow arrow at top
    svg.arrow(cx, top_y - 24, cx, top_y - 4, color=C["teal"], stroke_width=2.8, head_len=8, head_w=4.2)
    svg.text(cx + 16, top_y - 10, "注水率 A", size=18, fill=C["teal"], weight="700")

    # Right: Algebra & infinitesimal verification + speed curve
    x, y, w, h = svg.card(576, y0, 508, 446, "两种等价解法与上升速度随水位变化", title_color=C["olive"], num="②")
    svg.rect(x + 12, y + 8, w - 24, 118, rx=12, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.5)
    svg.text(x + 24, y + 36, "相似比：r / R = (h − y) / h  ⇒  r = R(1 − y/h)", size=18.5, fill=C["ink"], weight="700")
    svg.text(x + 24, y + 68, "微元直觉：A dt = πr² dy ⇒ dy/dt = A / (πr²)", size=18.5, fill=C["olive"], weight="700")
    svg.text(x + 24, y + 102, "当 y = h/2 时，r = R/2 ⇒ dy/dt = 4A / (πR²)", size=19, fill=C["rust"], weight="700")

    # Plot dy/dt vs y/h
    p2 = Plot2D(
        svg,
        x + 12,
        y + 142,
        w - 24,
        214,
        0,
        0.85,
        0,
        12,
        xlabel="y/h",
        ylabel="速度比",
        xticks=[(0.25, "0.25"), (0.5, "0.5"), (0.75, "0.75")],
        yticks=[(1, "1×"), (4, "4×"), (8, "8×")],
        show_origin=False,
    )
    p2.curve(lambda u: 1.0 / ((1.0 - u) ** 2), 0.0, 0.71, color=C["rust"], stroke_width=3.2)
    p2.dot(0.0, 1.0, r=4.8, fill=C["teal"])
    p2.dot(0.5, 4.0, r=5.6, fill=C["rust"])
    p2.vline(0.5, 0, 4.0, color=C["rust"], width=1.6)
    p2.hline(4.0, 0, 0.5, color=C["rust"], width=1.6)
    p2.label(0.5, 4.0, "y=h/2 时为底速的 4 倍", dx=10, dy=-10, size=18, fill=C["rust"])
    p2.label(0.04, 1.8, "初始速度 A/(πR²)", size=17.5, fill=C["teal"])

    svg.footer_notes(
        634,
        [
            "注意容器朝向：本题为底在下、顶在上的正圆锥（V = 总锥 − 上方空锥），水面越高截面积 πr² 越小，上升越快。",
            "微元法 dV = A dt = πr² dy 与先写 V(y) 再对 t 求导结果完全一致，可用来快速验算。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_14_trig_leibniz() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 14 讲 · 高阶导数与 Leibniz 公式",
        "正余弦高阶导数的相位旋转与 Leibniz 公式多项式截断",
        "左图：每求导一次相位逆时针加 π/2；右图：例 5 中 (3x²−2) 的三阶及以上导数全为 0，只留 3 项",
        "teal",
    )

    # Left: Phase cycle for sin x / cos x
    x, y, w, h = svg.card(36, y0, 468, 464, "例 2：每求导一次，相位 +π/2", title_color=C["teal"], num="①")
    cx, cy, R = x + w / 2, y + 188, 108.0
    svg.circle(cx, cy, R, fill="none", stroke=C["divider"], stroke_width=2.0)
    # 4 nodes at East (sin), North (cos), West (-sin), South (-cos) — wait:
    # sin(x + 0) -> sin(x + pi/2) = cos -> sin(x + pi) = -sin -> sin(x + 3pi/2) = -cos
    nodes = [
        (cx + R, cy, "sin x", "n=0,4,…", C["teal"], C["teal_bg"]),
        (cx, cy - R, "cos x", "n=1,5,…", C["olive"], C["olive_bg"]),
        (cx - R, cy, "−sin x", "n=2,6,…", C["rust"], C["rust_bg"]),
        (cx, cy + R, "−cos x", "n=3,7,…", C["plum"], C["plum_bg"]),
    ]
    # Counter-clockwise arcs with arrows
    for ang_s, ang_e in [(0.38, 1.18), (1.95, 2.75), (3.52, 4.32), (5.09, 5.89)]:
        pts = [(cx + R * math.cos(a), cy - R * math.sin(a)) for a in [ang_s + (ang_e - ang_s) * i / 18 for i in range(19)]]
        svg.polyline(pts, stroke=C["gold"], stroke_width=2.8)
        x1, y1 = pts[-2]
        x2, y2 = pts[-1]
        svg.arrow(x1, y1, x2, y2, color=C["gold"], stroke_width=2.8, head_len=9, head_w=4.2)
    for nx, ny, lbl, sub, fg, bg in nodes:
        svg.rect(nx - 52, ny - 26, 104, 52, rx=12, fill=bg, stroke=fg, stroke_width=2.0)
        svg.text(nx, ny - 2, lbl, size=20, fill=fg, weight="700", anchor="middle", math_font=True)
        svg.text(nx, ny + 18, sub, size=15.5, fill=C["muted"], anchor="middle")
    svg.text(cx, cy + 6, "求导 d/dx", size=20, fill=C["gold"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 346, "(sin x)⁽ⁿ⁾ = sin(x + nπ/2)", size=21, fill=C["teal"], weight="700", anchor="middle", math_font=True)
    svg.text(x + w / 2, y + 380, "(cos x)⁽ⁿ⁾ = cos(x + nπ/2)", size=21, fill=C["olive"], weight="700", anchor="middle", math_font=True)

    # Right: Leibniz truncation for Example 5: ((3x^2 - 2) * sin(2x))^(100)
    x, y, w, h = svg.card(524, y0, 560, 464, "例 5：Leibniz 公式截断 [(3x²−2)sin 2x]⁽¹⁰⁰⁾", title_color=C["rust"], num="②")
    svg.text(x + 16, y + 26, "设 u = sin 2x，v = 3x² − 2（把低次多项式放进 v！）", size=19, fill=C["ink"], weight="700")
    cols = [
        ("k = 0", "C₁₀₀⁰ = 1", "v⁽⁰⁾ = 3x² − 2", "u⁽¹⁰⁰⁾ = 2¹⁰⁰ sin 2x", C["teal"], C["teal_bg"]),
        ("k = 1", "C₁₀₀¹ = 100", "v⁽¹⁾ = 6x", "u⁽⁹⁹⁾ = −2⁹⁹ cos 2x", C["olive"], C["olive_bg"]),
        ("k = 2", "C₁₀₀² = 4950", "v⁽²⁾ = 6", "u⁽⁹⁸⁾ = −2⁹⁸ sin 2x", C["gold"], C["gold_bg"]),
        ("k ≥ 3", "后续 98 项", "v⁽ᵏ⁾ ≡ 0", "全部归零！", C["rust"], C["rust_bg"]),
    ]
    for i, (ck, comb, vd, ud, fg, bg) in enumerate(cols):
        ry = y + 48 + i * 68
        svg.rect(x + 14, ry, w - 28, 56, rx=10, fill=bg, stroke=fg, stroke_width=1.6)
        svg.text(x + 30, ry + 35, ck, size=19, fill=fg, weight="700")
        svg.text(x + 106, ry + 35, comb, size=18, fill=C["ink"])
        svg.text(x + 230, ry + 35, vd, size=18.5, fill=fg, weight="700", math_font=True)
        svg.text(x + 365, ry + 35, ud, size=18, fill=C["ink"], math_font=True, max_width=165)

    svg.rect(x + 14, y + 324, w - 28, 60, rx=10, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.5)
    svg.text(x + w / 2, y + 350, "三项相加即得最终结果（提取 2⁹⁸）：", size=18, fill=C["slate"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 375, "2⁹⁸ [ (12x² − 29708) sin 2x − 1200x cos 2x ]", size=19, fill=C["ink"], weight="700", anchor="middle", math_font=True)

    svg.footer_notes(
        652,
        [
            "左图：正弦和余弦每求导一次相位都固定加 π/2，四阶一循环，因此 sin(2x)⁽¹⁰⁰⁾ 的相位加 50π 回到 sin 2x。",
            "右图：用 Leibniz 公式时务必把低次多项式放在被逐次求导的因子位置，超过其次数后所有高阶项瞬间消失。",
        ],
    )
    return svg.render()


def gen_14_second_diff() -> str:
    svg = SvgCanvas(1120, 800)
    y0 = svg.header(
        "第 14 讲 · 二阶微分与参数二阶导数",
        "高阶微分为何没有形式不变性？（例 9 与例 8 易错对照）",
        "中间变量 u 的微分 du = g'(x)dx 随 x 变化，再微分时 d²u = g''(x)dx² ≠ 0，必须补上 f'(u)d²u",
        "rust",
    )

    # Left: d^2y comparison for x vs u = g(x)
    x, y, w, h = svg.card(36, y0, 524, 446, "例 9：y = e^(sin x) 的二阶微分拆解", title_color=C["rust"], num="①")
    # Row 1: Independent variable x
    svg.rect(x + 14, y + 10, w - 28, 96, rx=12, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.6)
    svg.text(x + 28, y + 38, "情形 A：x 是自变量（dx 为常数 ⇒ d²x = 0）", size=19, fill=C["teal"], weight="700")
    svg.text(x + 28, y + 70, "d(f'(x) dx) = f''(x) dx² + f'(x)·0 = f''(x) dx²", size=19, fill=C["ink"], math_font=True)
    svg.text(x + 28, y + 96, "形式简洁，仅在自变量下成立", size=17.5, fill=C["muted"])

    # Row 2: Intermediate variable u = sin x
    svg.rect(x + 14, y + 122, w - 28, 146, rx=12, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.6)
    svg.text(x + 28, y + 150, "情形 B：u = sin x 是中间变量（d²u ≠ 0！）", size=19, fill=C["rust"], weight="700")
    svg.text(x + 28, y + 184, "d²y = d(f'(u) du) = f''(u) du²  +  f'(u) d²u", size=19.5, fill=C["ink"], weight="700", math_font=True)
    svg.text(x + 28, y + 218, "第一项：e^(sin x) cos²x dx²   （错解只算了这项！）", size=18, fill=C["muted"])
    svg.text(x + 28, y + 250, "漏掉项：e^(sin x)(−sin x dx²) （来自 d²u = −sin x dx²）", size=18, fill=C["rust"], weight="700")

    # Row 3: Correct combined result
    svg.rect(x + 14, y + 284, w - 28, 82, rx=12, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.6)
    svg.text(x + 28, y + 314, "✔ 合并后与直接求 y'' dx² 完全一致：", size=19, fill=C["olive"], weight="700")
    svg.text(x + 28, y + 348, "d²y = e^(sin x) (cos²x − sin x) dx²", size=20, fill=C["ink"], weight="700", math_font=True)

    # Right: Parametric 2nd derivative pitfall (Example 8 cycloid)
    x, y, w, h = svg.card(580, y0, 504, 446, "参数二阶导防错：为何分母是 [φ'(t)]³？", title_color=C["teal"], num="②")
    svg.rect(x + 14, y + 10, w - 28, 72, rx=12, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.6)
    svg.text(x + 28, y + 40, "✘ 常见错误：y''(x) ≠ ψ''(t) / φ''(t)", size=19.5, fill=C["rust"], weight="700")
    svg.text(x + 28, y + 68, "（对 t 求两次导再相除，漏掉了 dt/dx = 1/φ'(t)）", size=17.5, fill=C["ink"])

    # Step flow
    svg.rect(x + 14, y + 98, w - 28, 74, rx=12, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 128, "第 1 步：y'(x) = ψ'(t) / φ'(t) ≜ ξ(t)", size=19, fill=C["slate"], weight="700", math_font=True)
    svg.text(x + 28, y + 158, "把 ξ(t) 与 x = φ(t) 组成新参数方程再对 x 求导", size=17.5, fill=C["ink"])

    svg.arrow(x + w / 2, y + 174, x + w / 2, y + 196, color=C["teal"], stroke_width=2.4)
    svg.rect(x + 14, y + 200, w - 28, 86, rx=12, fill=C["teal_bg"], stroke=C["teal"], stroke_width=1.8)
    svg.text(x + w / 2, y + 234, "y''(x) = ξ'(t) / φ'(t) = [ψ''φ' − ψ'φ''] / [φ'(t)]³", size=19.5, fill=C["teal"], weight="700", anchor="middle", math_font=True)
    svg.text(x + w / 2, y + 266, "商法则给出 [φ']²，再除以 φ' 合计三次方", size=18, fill=C["ink"], anchor="middle")

    svg.rect(x + 14, y + 300, w - 28, 66, rx=12, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.5)
    svg.text(x + 28, y + 328, "例 8 旋轮线：ξ(t) = cot(t/2)，φ'(t) = 1 − cos t", size=18, fill=C["gold"], weight="700")
    svg.text(x + 28, y + 354, "y''(x) = −¼ csc⁴(t/2)，在顶点 t=π 处为 −1/4 < 0（上凸）", size=18, fill=C["ink"])

    svg.footer_notes(
        634,
        [
            "一阶微分有形式不变性（dy = f'(u)du），但二阶微分必须保留乘积法则中 f'(u)·d(du) 项，不能照搬 f''(u)du²。",
            "这也解释了为何不能把 d²y/dx² 随意当分式约分；参数二阶导的规范写法永远是 (d/dt)(dy/dx) ÷ (dx/dt)。",
        ],
        accent=C["rust"],
    )
    return svg.render()


def gen_15_cauchy_mvt() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 15 讲 · 柯西中值定理",
        "Cauchy 中值定理的参数曲线几何意义与反例失效原因",
        "左图：平面参数曲线 (g(t), f(t)) 存在一点 ξ 使切线平行于端点弦 AB；右图：g'(0)=0 产生尖点导致定理失效",
        "teal",
    )

    # Left: Smooth parametric curve (g(t), f(t))
    x, y, w, h = svg.card(36, y0, 514, 464, "几何意义：参数曲线上存在与弦 AB 平行的切线", title_color=C["teal"], num="①")
    p1 = Plot2D(svg, x + 12, y + 8, w - 24, 340, 0.2, 4.4, 0.2, 3.8, xlabel="X = g(t)", ylabel="Y = f(t)", show_grid=False, show_origin=False)
    # Parameter t in [0, 1]: g(t) = 0.7 + 3.1*t, f(t) = 0.8 + 1.5*t + 1.1*sin(pi*t)
    # Wait make g nonlinear so it truly feels parametric: g(t) = 0.7 + 1.8*t + 1.3*t^2, f(t) = 0.8 + 0.6*t + 1.35*sin(pi*t)
    # Endpoints: t=0 -> (0.7, 0.8); t=1 -> (3.8, 1.4). Chord slope = (1.4 - 0.8) / (3.8 - 0.7) = 0.6 / 3.1 = 0.19355
    gx = lambda t: 0.7 + 1.8 * t + 1.3 * t * t
    fy = lambda t: 0.8 + 0.6 * t + 1.35 * math.sin(math.pi * t)
    gxp = lambda t: 1.8 + 2.6 * t
    fyp = lambda t: 0.6 + 1.35 * math.pi * math.cos(math.pi * t)
    k_chord = (fy(1.0) - fy(0.0)) / (gx(1.0) - gx(0.0))
    # Find xi where fyp(xi)/gxp(xi) == k_chord
    lo, hi = 0.0, 1.0
    for _ in range(40):
        m = (lo + hi) / 2
        if fyp(m) - k_chord * gxp(m) > 0:
            lo = m
        else:
            hi = m
    xi = (lo + hi) / 2
    p1.parametric(gx, fy, 0.0, 1.0, color=C["teal"], stroke_width=3.4)
    # Chord AB
    svg.line(p1.sx(gx(0)), p1.sy(fy(0)), p1.sx(gx(1)), p1.sy(fy(1)), stroke=C["olive"], stroke_width=2.6, dash="7,4", clip=p1.clip)
    # Tangent at xi
    x_xi, y_xi = gx(xi), fy(xi)
    p1.curve(lambda u: y_xi + k_chord * (u - x_xi), x_xi - 1.25, x_xi + 1.25, color=C["rust"], stroke_width=2.8)
    p1.dot(gx(0), fy(0), r=5.4, fill=C["olive"])
    p1.dot(gx(1), fy(1), r=5.4, fill=C["olive"])
    p1.dot(x_xi, y_xi, r=5.8, fill=C["rust"])
    p1.label(gx(0), fy(0), "A(g(a), f(a))", dx=6, dy=22, size=18, fill=C["olive"])
    p1.label(gx(1), fy(1), "B(g(b), f(b))", dx=0, dy=-16, size=18, fill=C["olive"], anchor="end")
    p1.label(x_xi, y_xi, "P(g(ξ), f(ξ))", dx=-12, dy=-18, size=19, fill=C["rust"], anchor="end")
    p1.label(2.15, 0.85, "弦斜率 [f(b)−f(a)] / [g(b)−g(a)]", size=18, fill=C["olive"], anchor="middle")
    p1.label(4.2, 2.95, "切线斜率 f'(ξ)/g'(ξ)", size=18, fill=C["rust"], anchor="end")
    svg.text(x + w / 2, y + 382, "同一参数 ξ 同时决定切向量的两个分量 (g'(ξ), f'(ξ))", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Counterexample f(t)=t^2, g(t)=t^3 on [-1, 1] -> cusp Y = X^(2/3)
    x, y, w, h = svg.card(570, y0, 514, 464, "反例：f(t)=t², g(t)=t³（t∈[−1,1]，g'(0)=0）", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.35,
        1.35,
        -0.25,
        1.35,
        xlabel="X = t³",
        ylabel="Y = t²",
        xticks=[(-1, "−1"), (1, "1")],
        yticks=[(0.5, "0.5"), (1.0, "1")],
    )
    p2.parametric(lambda t: t ** 3, lambda t: t ** 2, -1.0, 1.0, samples=260, color=C["rust"], stroke_width=3.4)
    # Horizontal chord between A(-1,1) and B(1,1)
    svg.line(p2.sx(-1), p2.sy(1), p2.sx(1), p2.sy(1), stroke=C["olive"], stroke_width=2.6, dash="6,4", clip=p2.clip)
    p2.vline(0, -0.1, 0.85, color=C["plum"], width=2.0, dash="4,4")
    p2.dot(-1, 1, r=5.2, fill=C["olive"])
    p2.dot(1, 1, r=5.2, fill=C["olive"])
    p2.dot(0, 0, r=6.0, fill=C["plum"])
    p2.label(-1, 1, "A(−1,1)", dx=4, dy=-12, size=18, fill=C["olive"])
    p2.label(1, 1, "B(1,1)", dx=-4, dy=-12, size=18, fill=C["olive"], anchor="end")
    p2.label(0, 1.06, "弦水平（斜率 = 0）", size=18.5, fill=C["olive"], anchor="middle")
    p2.label(0.08, 0.14, "t=0 处 g'(0)=0 → 竖直尖点", size=18, fill=C["plum"])
    p2.label(0.08, 0.36, "其余点斜率 2/(3t) 永不为 0！", size=18, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "缺 g'(t) ≠ 0 时，曲线在尖点拐弯，全程无水平切线", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：用同一个辅助函数 φ(t) 施加 Rolle 定理，才保证分子与分母取的是同一个中值点 ξ（而非两次 Lagrange 错相除）。",
            "右图：t ∈ [−1,1] 上端点等高（斜率 0），但曲线 Y = X^(2/3) 在原点形成尖点，导数比 2/(3ξ) 无处等于 0。",
        ],
    )
    return svg.render()


def gen_16_taylor_peano() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 16 讲 · 带 Peano 余项的泰勒定理",
        "泰勒多项式的逐阶贴合：sin x 与 eˣ 在 x₀ = 0 的逼近过程",
        "每提高一阶，多项式在原点处与原函数重合更高一阶导数，高阶精度贴合区间随之拓宽",
        "teal",
    )

    # Left: sin x and T1, T3, T5
    x, y, w, h = svg.card(36, y0, 514, 464, "例 2：sin x 与 T₁、T₃、T₅（奇函数逐阶贴合）", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -4.2,
        4.2,
        -2.2,
        2.2,
        xlabel="x",
        ylabel="y",
        xticks=[(-math.pi, "−π"), (math.pi, "π")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    p1.curve(lambda t: t, -2.2, 2.2, color=C["muted"], stroke_width=2.0, dash="5,4")
    p1.curve(lambda t: t - t ** 3 / 6, -3.2, 3.2, color=C["gold"], stroke_width=2.4, dash="6,4")
    p1.curve(lambda t: t - t ** 3 / 6 + t ** 5 / 120, -3.9, 3.9, color=C["rust"], stroke_width=2.6)
    p1.curve(math.sin, -4.1, 4.1, color=C["teal"], stroke_width=3.6)
    p1.dot(0, 0, r=5.0, fill=C["ink"])
    p1.label(1.9, 1.82, "T₁ = x", size=18, fill=C["muted"])
    p1.label(2.75, -1.55, "T₃ = x − x³/6", size=18, fill=C["gold"], anchor="end")
    p1.label(3.65, 1.55, "T₅", size=19, fill=C["rust"])
    p1.label(3.75, math.sin(3.75), "sin x", dx=-4, dy=22, size=20, fill=C["teal"], anchor="end")
    svg.text(x + w / 2, y + 382, "T₅ 在 [−π/2, π/2] 上已几乎与 sin x 肉眼重合", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    # Right: e^x and T1, T2, T3
    x, y, w, h = svg.card(570, y0, 514, 464, "例 1：eˣ 与 T₁、T₂、T₃（从切线到三次曲线）", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.6,
        2.5,
        -0.8,
        8.5,
        xlabel="x",
        ylabel="y",
        xticks=[(-2, "−2"), (-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(1, "1"), (3, "3"), (6, "6")],
    )
    p2.curve(lambda t: 1 + t, -2.0, 2.4, color=C["muted"], stroke_width=2.0, dash="5,4")
    p2.curve(lambda t: 1 + t + 0.5 * t * t, -2.5, 2.4, color=C["gold"], stroke_width=2.4, dash="6,4")
    p2.curve(lambda t: 1 + t + 0.5 * t * t + t ** 3 / 6, -2.4, 2.4, color=C["olive"], stroke_width=2.6)
    p2.curve(math.exp, -2.5, 2.18, color=C["rust"], stroke_width=3.6)
    p2.dot(0, 1, r=5.0, fill=C["ink"])
    p2.label(2.05, math.exp(2.05), "eˣ", dx=-10, dy=-2, size=20, fill=C["rust"], anchor="end")
    p2.label(2.35, 1 + 2.35 + 0.5 * 2.35 ** 2 + 2.35 ** 3 / 6, "T₃", dx=-4, dy=18, size=19, fill=C["olive"], anchor="end")
    p2.label(2.35, 1 + 2.35 + 0.5 * 2.35 ** 2, "T₂", dx=-4, dy=18, size=19, fill=C["gold"], anchor="end")
    p2.label(2.35, 3.35, "T₁=1+x", dx=-4, dy=20, size=18, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "Rₙ(x) = f(x) − Tₙ(x) = o(xⁿ)（局部定性，适合算极限）", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：T₁ 是切线（一阶），T₃ 修正了弯曲方向，T₅ 在约 [−2, 2] 范围内已高度贴合 sin x，离原点越远才逐渐分开。",
            "右图：每多加一项 xⁿ/n!，多匹配一阶导数，但 Peano 余项只管 x → 0 时的趋零阶数，不提供具体误差数值界。",
        ],
    )
    return svg.render()


def gen_17_lagrange_ex8() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 17 讲 · 带 Lagrange 余项的泰勒定理",
        "定量误差界（例 7）与双向展开估计导数上界（例 8）",
        "Lagrange 余项把误差写成具体数值界；例 8 从内点 x 同时向 0 与 1 展开并相消 f(x) 导出 |f'(x)| ≤ 3",
        "teal",
    )

    # Left: Example 7 error |sin x - P_9(x)| on [0, pi] vs bound x^11 / 11!
    x, y, w, h = svg.card(36, y0, 514, 464, "例 7：P₉(x) 逼近 sin x 在 [0, π] 的误差曲线", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        3.35,
        -0.0006,
        0.0085,
        xlabel="x",
        ylabel="误差",
        xticks=[(1.0, "1"), (2.0, "2"), (math.pi, "π")],
        yticks=[(0.002, "0.002"), (0.005, "0.005"), (0.00737, "0.0074")],
        show_origin=False,
    )
    def p9(t: float) -> float:
        return t - t**3 / 6 + t**5 / 120 - t**7 / 5040 + t**9 / 362880
    fact11 = math.factorial(11)
    p1.shade_between(lambda t: (t ** 11) / fact11, lambda t: 0.0, 0.0, math.pi, fill=C["rust_bg"], opacity=0.55)
    p1.curve(lambda t: (t ** 11) / fact11, 0.0, math.pi, color=C["rust"], stroke_width=2.8, dash="6,4")
    p1.curve(lambda t: abs(math.sin(t) - p9(t)), 0.0, math.pi, color=C["teal"], stroke_width=3.4)
    p1.hline((math.pi ** 11) / fact11, 0, math.pi, color=C["gold"], width=1.8, dash="4,4")
    p1.dot(math.pi, (math.pi ** 11) / fact11, r=5.2, fill=C["rust"])
    p1.dot(math.pi, abs(math.sin(math.pi) - p9(math.pi)), r=5.2, fill=C["teal"])
    p1.label(2.65, 0.0076, "最大理论界 π¹¹/11! ≈ 0.00737", size=17.5, fill=C["gold"], anchor="end")
    p1.label(2.75, 0.0036, "Lagrange 界 x¹¹/11!", size=18, fill=C["rust"], anchor="end")
    p1.label(2.95, 0.0064, "实测 |sin x − P₉(x)|≈0.0069", dx=-24, dy=12, size=17.5, fill=C["teal"], anchor="end")
    svg.text(x + w / 2, y + 382, "实测误差全程严格落在 Lagrange 理论误差界之下", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    # Right: Example 8 two-way expansion diagram + bound curve 2 + (1-x)^2 + x^2 <= 3
    x, y, w, h = svg.card(570, y0, 514, 464, "例 8：从 x 双向展开到 0 和 1 估计 |f'(x)|", title_color=C["plum"], num="②")
    # Top schematic: interval [0, 1] with x and arrows to 0 and 1
    iy = y + 60
    lx, rx = x + 46, x + w - 46
    mx = lx + (rx - lx) * 0.42
    svg.line(lx, iy, rx, iy, stroke=C["ink"], stroke_width=3.0)
    svg.circle(lx, iy, 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.5)
    svg.circle(rx, iy, 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.5)
    svg.circle(mx, iy, 6.2, fill=C["rust"], stroke=C["card"], stroke_width=1.5)
    svg.text(lx, iy + 26, "0（|f(0)|≤1）", size=17, fill=C["teal"], weight="700", anchor="middle")
    svg.text(rx, iy + 26, "1（|f(1)|≤1）", size=17, fill=C["teal"], weight="700", anchor="middle")
    svg.text(mx, iy + 26, "任取 x", size=18, fill=C["rust"], weight="700", anchor="middle")
    svg.arrow(mx - 8, iy - 16, lx + 8, iy - 16, color=C["plum"], stroke_width=2.4)
    svg.text((lx + mx) / 2, iy - 26, "展开到 0（余项含 η）", size=16.5, fill=C["plum"], weight="700", anchor="middle")
    svg.arrow(mx + 8, iy - 16, rx - 8, iy - 16, color=C["olive"], stroke_width=2.4)
    svg.text((mx + rx) / 2, iy - 26, "展开到 1（余项含 ξ）", size=16.5, fill=C["olive"], weight="700", anchor="middle")

    # Bottom plot: bound function B(x) = 2 + x^2 + (1-x)^2 on [0,1]
    p2 = Plot2D(
        svg,
        x + 12,
        y + 114,
        w - 24,
        232,
        -0.08,
        1.1,
        1.8,
        3.35,
        xlabel="x",
        ylabel="上界",
        xticks=[(0.0, "0"), (0.5, "1/2"), (1.0, "1")],
        yticks=[(2.0, "2"), (2.5, "2.5"), (3.0, "3")],
        show_origin=False,
    )
    p2.hline(3.0, 0, 1.05, color=C["rust"], width=2.0, dash="6,4")
    p2.curve(lambda t: 2.0 + t * t + (1 - t) ** 2, 0.0, 1.0, color=C["plum"], stroke_width=3.2)
    p2.dot(0.0, 3.0, r=5.0, fill=C["rust"])
    p2.dot(1.0, 3.0, r=5.0, fill=C["rust"])
    p2.dot(0.5, 2.5, r=5.0, fill=C["olive"])
    p2.label(0.5, 2.5, "中点最紧：|f'(1/2)| ≤ 2.5", dy=24, size=18, fill=C["olive"], anchor="middle")
    p2.label(0.56, 3.12, "一致上界：2 + x² + (1−x)² ≤ 3", size=18, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 382, "两展开式相减消去未知的 f(x)，直接分离出 f'(x)", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：Peano 余项只说 o(x⁹)，无法给出误差数字；Lagrange 余项通过 |sin⁽¹¹⁾(ξ)| ≤ 1 直接锁定最大误差 ≤ 0.00737。",
            "右图：端点处二次项和 x²+(1−x)² 达到最大 1，故全区间上 |f'(x)| ≤ 3，这是二阶导数控一阶导数的标准构造。",
        ],
    )
    return svg.render()


def gen_18_extrema_global() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 18 讲 · 函数的极值与最值",
        "极值 vs 最值（例 4）与单调性比较 e^π > π^e（例 2）",
        "左图：极大值 4/27 小于右端点值 3/8，提醒求最值绝不能漏端点；右图：ln x / x 在 x = e 达峰",
        "teal",
    )

    # Left: Example 4 f(x) = (x-1)(x-2)^2 on [0, 5/2]
    x, y, w, h = svg.card(36, y0, 514, 464, "例 4：f(x) = (x−1)(x−2)² 在 [0, 5/2]", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.2,
        2.8,
        -4.4,
        1.1,
        xlabel="x",
        ylabel="y",
        xticks=[(4 / 3, "4/3"), (2.0, "2"), (2.5, "5/2")],
        yticks=[(-4, "−4"), (-2, "−2"), (0.375, "3/8")],
    )
    f4 = lambda t: (t - 1) * (t - 2) ** 2
    p1.curve(f4, 0.0, 2.5, color=C["teal"], stroke_width=3.4)
    pts4 = [
        (0.0, -4.0, "最小值 (0,−4)", C["rust"], 12, -10, "start"),
        (4 / 3, 4 / 27, "极大 4/27≈0.15", C["gold"], -10, -16, "end"),
        (2.0, 0.0, "极小 (2,0)", C["olive"], 0, -16, "middle"),
        (2.5, 3 / 8, "最大值 (5/2, 3/8)", C["rust"], -10, -14, "end"),
    ]
    for xv, yv, lbl, col, dx, dy, anc in pts4:
        p1.dot(xv, yv, r=5.4, fill=col)
        p1.label(xv, yv, lbl, dx=dx, dy=dy, size=17.5, fill=col, anchor=anc)
    p1.hline(3 / 8, 0, 2.5, color=C["rust"], width=1.4, dash="4,4")
    svg.text(x + w / 2, y + 382, "极值是局部概念；闭区间最值须把端点与驻点一起比较", size=18, fill=C["ink"], weight="700", anchor="middle", max_width=w - 28)

    # Right: Example 2 f(x) = ln x / x comparing e^pi vs pi^e + f''(0)=0 inset
    x, y, w, h = svg.card(570, y0, 514, 464, "例 2：f(x) = ln x / x 在 x = e 取唯一峰值", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0.4,
        6.5,
        -0.18,
        0.46,
        xlabel="x",
        ylabel="ln x / x",
        xticks=[(1, "1"), (math.e, "e"), (math.pi, "π"), (5, "5")],
        yticks=[(1 / math.e, "1/e")],
        show_origin=False,
    )
    p2.curve(lambda t: math.log(t) / t, 0.85, 6.4, color=C["olive"], stroke_width=3.4)
    p2.vline(math.e, 0, 1 / math.e, color=C["rust"], width=2.0)
    p2.vline(math.pi, 0, math.log(math.pi) / math.pi, color=C["teal"], width=2.0)
    p2.dot(math.e, 1 / math.e, r=5.8, fill=C["rust"])
    p2.dot(math.pi, math.log(math.pi) / math.pi, r=5.4, fill=C["teal"])
    p2.label(math.e, 1 / math.e, "峰值 (e, 1/e≈0.368)", dx=6, dy=-14, size=18, fill=C["rust"])
    p2.label(math.pi, math.log(math.pi) / math.pi, "(π, ln π/π≈0.364)", dx=10, dy=20, size=18, fill=C["teal"])
    p2.label(1.6, 0.16, "f'>0 严格增", size=18, fill=C["olive"], anchor="middle")
    p2.label(4.9, 0.24, "f'<0 严格减", size=18, fill=C["teal"], anchor="middle")
    svg.text(x + w / 2, y + 382, "ln e / e > ln π / π  ⇔  π ln e > e ln π  ⇔  e^π > π^e", size=17.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 24)

    svg.footer_notes(
        652,
        [
            "左图：驻点 x=4/3 是极大值点（f''=−2<0），但全局最大在右端点 x=5/2（值 0.375 > 0.148），全局最小在左端点 x=0。",
            "右图：比较 aᵇ 与 bᵃ（a,b>0）统一取对数转为比较 ln a / a 与 ln b / b，以分界点 e 判断大小关系。",
        ],
    )
    return svg.render()


def gen_18_canal_trapezoid() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 18 讲 · 例 5（水渠横截面最大面积）",
        "三边等长 b 的等腰梯形水渠：为何张角 θ = π/3 面积最大？",
        "左图：精确剖面几何与可行角范围 θ ∈ [0, 2π/3]；右图：面积函数 f(θ) = b²(1+cos θ)sin θ 的极值曲线",
        "olive",
    )

    # Left: Exact trapezoid geometry for optimal theta = pi/3
    x, y, w, h = svg.card(36, y0, 514, 464, "水渠横截面几何（底与两腰均长 b）", title_color=C["teal"], num="①")
    # Draw optimal trapezoid (theta = 60 deg): base b = 150px, slant = 150px
    b_px = 148.0
    th = math.pi / 3
    cx = x + w / 2
    by = y + 236
    xbl, xbr = cx - b_px / 2, cx + b_px / 2
    xtl, xtr = xbl - b_px * math.cos(th), xbr + b_px * math.cos(th)
    ty = by - b_px * math.sin(th)
    # Filled water cross-section
    svg.polygon([(xbl, by), (xbr, by), (xtr, ty), (xtl, ty)], fill=C["teal_bg"], stroke=C["teal"], stroke_width=3.2)
    # Outward base extension lines to show angle theta
    svg.line(xbr, by, xtr + 16, by, stroke=C["muted"], stroke_width=1.8, dash="5,4")
    svg.line(xbl, by, xtl - 16, by, stroke=C["muted"], stroke_width=1.8, dash="5,4")
    # Height drop line
    svg.line(xtr, ty, xtr, by, stroke=C["rust"], stroke_width=2.0, dash="5,3")
    # Angle arc at right corner
    arc_r = 34.0
    arc_pts = [(xbr + arc_r * math.cos(a), by - arc_r * math.sin(a)) for a in [th * i / 16 for i in range(17)]]
    svg.polyline(arc_pts, stroke=C["rust"], stroke_width=2.4)
    svg.text(xbr + 44, by - 16, "θ", size=21, fill=C["rust"], weight="700", italic=True)
    # Dimension labels
    svg.text(cx, by + 26, "底边 b", size=20, fill=C["ink"], weight="700", anchor="middle")
    svg.text((xbl + xtl) / 2 - 20, (by + ty) / 2 + 4, "腰 b", size=20, fill=C["teal"], weight="700", anchor="end")
    svg.text(xtr + 10, (by + ty) / 2 + 4, "高 b sin θ", size=18.5, fill=C["rust"], weight="700")
    svg.text(cx, ty - 14, "上底 = b + 2b cos θ", size=19.5, fill=C["teal"], weight="700", anchor="middle")
    svg.text((xbr + xtr) / 2, by + 22, "b cos θ", size=17.5, fill=C["muted"], anchor="middle")

    # Small shape legend at bottom of left card
    svg.rect(x + 12, y + 292, w - 24, 92, rx=10, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.4)
    svg.text(x + 24, y + 322, "四种临界形态对比（可行域 θ ∈ [0, 2π/3]）：", size=18.5, fill=C["gold"], weight="700")
    svg.text(x + 24, y + 350, "• θ=0 展平（0）   • θ=π/3 六边形半截（最大 3√3/4 b²）", size=17, fill=C["ink"], max_width=w - 48)
    svg.text(x + 24, y + 374, "• θ=π/2 矩形（b²）  • θ=2π/3 正三角形（√3/4 b²）", size=17, fill=C["ink"], max_width=w - 48)

    # Right: Area function f(theta)/b^2 = (1 + cos theta)*sin theta
    x, y, w, h = svg.card(570, y0, 514, 464, "面积函数 f(θ)/b² = (1 + cos θ) sin θ", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.08,
        2.58,
        -0.08,
        1.52,
        xlabel="θ",
        ylabel="f(θ)/b²",
        xticks=[(math.pi / 3, "π/3"), (math.pi / 2, "π/2"), (2 * math.pi / 3, "2π/3")],
        yticks=[(0.433, "√3/4"), (1.0, "1"), (1.299, "3√3/4")],
    )
    fa = lambda t: (1 + math.cos(t)) * math.sin(t)
    p2.shade_between(fa, lambda t: 0.0, 0.0, 2 * math.pi / 3, fill=C["olive_bg"], opacity=0.45)
    p2.curve(fa, 0.0, 2 * math.pi / 3, color=C["olive"], stroke_width=3.4)
    opt_y = 3 * math.sqrt(3) / 4  # 1.2990
    p2.vline(math.pi / 3, 0, opt_y, color=C["rust"], width=2.0)
    p2.hline(opt_y, 0, math.pi / 3, color=C["rust"], width=1.6)
    p2.dot(math.pi / 3, opt_y, r=6.0, fill=C["rust"])
    p2.dot(math.pi / 2, 1.0, r=5.0, fill=C["teal"])
    p2.dot(2 * math.pi / 3, math.sqrt(3) / 4, r=5.0, fill=C["muted"])
    p2.label(math.pi / 3, opt_y, "最大点 (π/3, 3√3/4≈1.30)", dx=8, dy=-12, size=18, fill=C["rust"])
    p2.label(math.pi / 2, 1.0, "矩形 (π/2, 1)", dx=10, dy=-8, size=18, fill=C["teal"])
    p2.label(2 * math.pi / 3, math.sqrt(3) / 4, "三角形", dx=-8, dy=-14, size=17.5, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "f'(θ) = b²(2cos θ − 1)(cos θ + 1) = 0 ⇒ θ = π/3", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：θ 超过 π/2 后两腰向内收拢，到 θ = 2π/3 时上底缩为 0（b + 2b cos(2π/3) = 0），故可行域右端止于 2π/3。",
            "右图：当 θ = π/3（内角 120°）时截面积达到 1.299 b²，比直立矩形水渠（1.000 b²）高出约 30%。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_19_convexity_chords() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 19 讲 · 函数的凸性",
        "下凸函数三弦斜率递增（定理 1）与边界/二阶导反例",
        "左图：曲线在弦下方，随割线右移斜率依次不减；右图：端点可不连续、孤立点 f''=0 不破坏严格下凸",
        "teal",
    )

    # Left: Three chords slope monotonicity
    x, y, w, h = svg.card(36, y0, 534, 464, "定义与定理 1：弦在弧上，k_Ax ≤ k_AB ≤ k_xB", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0.0,
        4.4,
        -0.2,
        4.4,
        xlabel="x",
        ylabel="y",
        show_grid=False,
        show_origin=False,
    )
    fc = lambda t: 0.28 * (t - 0.5) ** 2 + 0.55
    x1, xm, x2 = 0.7, 2.1, 3.8
    y1, ym, y2 = fc(x1), fc(xm), fc(x2)
    p1.curve(fc, 0.2, 4.15, color=C["teal"], stroke_width=3.4)
    # Three chords
    svg.line(p1.sx(x1), p1.sy(y1), p1.sx(x2), p1.sy(y2), stroke=C["rust"], stroke_width=2.6, dash="7,4", clip=p1.clip)
    svg.line(p1.sx(x1), p1.sy(y1), p1.sx(xm), p1.sy(ym), stroke=C["olive"], stroke_width=2.4, clip=p1.clip)
    svg.line(p1.sx(xm), p1.sy(ym), p1.sx(x2), p1.sy(y2), stroke=C["plum"], stroke_width=2.4, clip=p1.clip)
    # Convex combination point on chord AB above xm
    t_comb = (xm - x1) / (x2 - x1)
    y_chord = (1 - t_comb) * y1 + t_comb * y2
    svg.line(p1.sx(xm), p1.sy(ym), p1.sx(xm), p1.sy(y_chord), stroke=C["gold"], stroke_width=2.4)
    p1.dot(xm, y_chord, r=4.8, fill=C["rust"])
    for xv, yv, col in [(x1, y1, C["ink"]), (xm, ym, C["teal"]), (x2, y2, C["ink"])]:
        p1.dot(xv, yv, r=5.4, fill=col)
        p1.vline(xv, 0, yv, color=C["divider"], width=1.4)
    p1.label(x1, 0, "x₁", dy=20, anchor="middle", size=19, fill=C["ink"])
    p1.label(xm, 0, "x", dy=20, anchor="middle", size=19, fill=C["teal"])
    p1.label(x2, 0, "x₂", dy=20, anchor="middle", size=19, fill=C["ink"])
    p1.label(1.4, (y1 + ym) / 2, "k₁（最缓）", dx=0, dy=22, size=18, fill=C["olive"], anchor="middle")
    p1.label(2.15, y_chord, "弦上点 ≥ f(x)", dx=-12, dy=-12, size=18, fill=C["rust"], anchor="end")
    p1.label(3.0, (ym + y2) / 2, "k₃（最陡）", dx=12, dy=14, size=18, fill=C["plum"])
    svg.text(x + w / 2, y + 382, "割线斜率单调增 ⇒ 可导时等价于 f' 递增（f'' ≥ 0）", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Two subtle counterexamples stacked
    x, y, w, h = svg.card(590, y0, 494, 464, "两条易错细节反例", title_color=C["rust"], num="②")
    # Top mini plot: Endpoint discontinuity
    p2 = Plot2D(svg, x + 10, y + 4, w - 20, 166, -0.15, 1.25, -0.15, 1.25, xlabel="x", ylabel="y", xticks=[(1, "1")], yticks=[(1, "1")])
    p2.curve(lambda t: t * t, 0.01, 1.0, color=C["rust"], stroke_width=3.2)
    p2.dot(0, 0, r=5.4, fill=C["rust"], hollow=True)
    p2.dot(0, 1, r=5.6, fill=C["rust"])
    p2.dot(1, 1, r=5.0, fill=C["rust"])
    svg.line(p2.sx(0), p2.sy(1), p2.sx(0.8), p2.sy(0.64), stroke=C["gold"], stroke_width=1.8, dash="5,3")
    p2.label(0.1, 1.04, "f(0)=1 仍满足下凸定义！", size=17.5, fill=C["rust"])
    p2.label(0.55, 0.14, "但 x=0 不连续（故定理 2 限开区间）", size=17, fill=C["ink"], anchor="middle")

    # Bottom mini plot: f(x) = x^4 strictly convex even though f''(0)=0
    p3 = Plot2D(svg, x + 10, y + 190, w - 20, 166, -1.35, 1.35, -0.15, 1.4, xlabel="x", ylabel="y", xticks=[(-1, "−1"), (1, "1")], yticks=[(1, "1")])
    p3.curve(lambda t: t ** 4, -1.08, 1.08, color=C["olive"], stroke_width=3.2)
    p3.dot(0, 0, r=5.4, fill=C["olive"])
    p3.label(0, 0.72, "y = x⁴：f''(0) = 0 仅孤立一点", size=18, fill=C["olive"], anchor="middle")
    p3.label(0, 0.36, "f' = 4x³ 仍严格增 ⇒ 严格下凸", size=18, fill=C["ink"], anchor="middle")
    svg.text(x + w / 2, y + 382, "f'' > 0 是严格下凸的充分条件，而非必要条件", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：把 x 写成 (1−t)x₁ + tx₂，弦上点高于曲线点直接等价于左弦、整弦、右弦斜率依次不减。",
            "右图：凸函数在开区间内部必连续（定理 2），但在闭区间端点可以向上跳起；严格下凸允许有限个孤立点 f''=0。",
        ],
    )
    return svg.render()


def gen_19_jensen_young() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 19 讲 · Jensen 不等式与 Young 不等式",
        "加权重心的几何位置（例 1）与 Young 不等式的双视角图解（例 2）",
        "左图：严格上凸函数 y = ln x 上各点重心落在曲线下方，导出 AM–GM；右图：面积法直观解释 ab ≤ aᵖ/p + bᑫ/q",
        "olive",
    )

    # Left: Jensen on concave ln x -> AM-GM
    x, y, w, h = svg.card(36, y0, 514, 464, "例 1：上凸函数 y = ln x 上的 Jensen 重心", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0.0,
        6.2,
        -0.8,
        2.1,
        xlabel="x",
        ylabel="ln x",
        xticks=[(1, "1"), (3, "3"), (5, "5")],
        yticks=[(0, "0"), (1, "1"), (1.8, "1.8")],
        show_origin=False,
    )
    p1.curve(math.log, 0.45, 6.0, color=C["teal"], stroke_width=3.4)
    # Three points x = 0.8, 2.5, 5.7 with equal weights 1/3
    xs = [0.8, 2.5, 5.7]
    ys = [math.log(v) for v in xs]
    xm = sum(xs) / 3  # 3.0
    ym_avg = sum(ys) / 3  # ln((0.8*2.5*5.7)^(1/3)) = ln(2.25) = 0.811
    y_curve = math.log(xm)  # ln(3) = 1.0986
    # Triangle of the 3 points on curve
    svg.polygon([p1.pt(u, v) for u, v in zip(xs, ys)], fill=C["gold_bg"], stroke=C["gold"], stroke_width=1.8, opacity=0.65, clip=p1.clip)
    for xv, yv in zip(xs, ys):
        p1.dot(xv, yv, r=5.0, fill=C["teal"])
    p1.dot(xm, ym_avg, r=5.6, fill=C["rust"])
    p1.dot(xm, y_curve, r=5.6, fill=C["olive"])
    svg.arrow(p1.sx(xm), p1.sy(ym_avg), p1.sx(xm), p1.sy(y_curve) + 6, color=C["rust"], stroke_width=2.4)
    p1.label(xm, y_curve, "ln(x̄) = ln 3 ≈ 1.10", dx=-6, dy=-16, size=18, fill=C["olive"], anchor="middle")
    p1.label(xm, ym_avg, "重心 Σλᵢ ln xᵢ ≈ 0.81", dx=10, dy=12, size=18, fill=C["rust"])
    p1.label(0.8, ys[0], "x₁", dx=8, dy=10, size=18, fill=C["teal"])
    p1.label(5.7, ys[2], "x₃", dx=-8, dy=-12, size=18, fill=C["teal"], anchor="end")
    svg.text(x + w / 2, y + 382, "Σλᵢ ln xᵢ ≤ ln(Σλᵢ xᵢ)  ⇒  ⁿ√(x₁⋯xₙ) ≤ (x₁+⋯+xₙ)/n", size=17.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 24)

    # Right: Young's inequality geometric area view (p = 3, q = 3/2, y = x^(p-1) = x^2)
    x, y, w, h = svg.card(570, y0, 514, 464, "例 2：Young 不等式 ab ≤ aᵖ/p + bᑫ/q 面积图", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.1,
        2.3,
        -0.2,
        4.3,
        xlabel="u",
        ylabel="v = uᵖ⁻¹",
        xticks=[(1.5, "a")],
        yticks=[(3.2, "b")],
    )
    # p = 3 -> v = u^2, inverse u = sqrt(v)
    a_v, b_v = 1.5, 3.2
    # Area under v = u^2 from 0 to a_v = a_v^3 / 3
    p2.shade_between(lambda u: u * u, lambda u: 0.0, 0.0, a_v, fill=C["teal_bg"], opacity=0.8)
    # Area left of u = sqrt(v) from 0 to b_v = b_v^(3/2) / (3/2)
    pts_left = [p2.pt(0, 0)] + [p2.pt(math.sqrt(v), v) for v in [b_v * i / 80 for i in range(81)]] + [p2.pt(0, b_v)]
    svg.polygon(pts_left, fill=C["olive_bg"], stroke="none", opacity=0.75, clip=p2.clip)
    # Rectangle [0, a] x [0, b]
    svg.rect(p2.sx(0), p2.sy(b_v), p2.sx(a_v) - p2.sx(0), p2.sy(0) - p2.sy(b_v), fill="none", stroke=C["rust"], stroke_width=2.8, dash="6,4", clip=p2.clip)
    # Small excess corner between u=a_v and u=sqrt(b_v) above curve
    p2.curve(lambda u: u * u, 0.0, 2.06, color=C["ink"], stroke_width=3.2)
    p2.dot(a_v, b_v, r=5.4, fill=C["rust"])
    p2.label(1.12, 0.52, "∫₀ᵃ uᵖ⁻¹du = aᵖ/p", size=18, fill=C["teal"], anchor="middle")
    p2.label(0.68, 2.35, "∫₀ᵇ vᑫ⁻¹dv = bᑫ/q", size=18, fill=C["olive"], anchor="middle")
    p2.label(a_v, b_v, "(a, b)", dx=8, dy=-8, size=19, fill=C["rust"])
    p2.label(1.62, 2.75, "多出角块", size=17, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "矩形 ab 始终被两块曲边面积覆盖；当 b = aᵖ⁻¹（即 aᵖ=bᑫ）取等", size=18, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：上凸函数上任意多点的加权组合（重心）都位于曲线下方；下凸函数则反之，重心位于曲线上方。",
            "右图：除了用 ln x 的上凸性代数证明 Young 不等式外，曲线 v = uᵖ⁻¹ 把平面劈成两块积分，直观表明多余角块非负。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_20_inflection_arcs() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 20 讲 · 函数作图核心特征",
        "拐点的切线穿越特征与一阶/二阶导数四象限弧段字典",
        "一阶导数定升降、二阶导数定弯曲；拐点必须是凹凸性变号点，仅 f''(x₀) = 0 不足以判定",
        "teal",
    )

    # Left: Inflection vs non-inflection (x^3 vs x^4)
    x, y, w, h = svg.card(36, y0, 514, 464, "拐点判定：y = x³（穿越）vs y = x⁴（不穿越）", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.35,
        1.35,
        -1.35,
        1.45,
        xlabel="x",
        ylabel="y",
        xticks=[(-1, "−1"), (1, "1")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    p1.hline(0, -1.25, 1.25, color=C["gold"], width=2.4, dash="6,4")
    p1.curve(lambda t: t ** 3, -1.12, 1.12, color=C["teal"], stroke_width=3.4)
    p1.curve(lambda t: t ** 4, -1.08, 1.08, color=C["rust"], stroke_width=3.0)
    p1.dot(0, 0, r=5.8, fill=C["gold"])
    p1.label(0.86, 0.86 ** 3, "y=x³（拐点）", dx=-10, dy=-12, size=18, fill=C["teal"], anchor="end")
    p1.label(-0.98, 0.98 ** 4, "y=x⁴（非拐点）", dx=8, dy=-12, size=18, fill=C["rust"])
    p1.label(-0.82, -0.78, "上凸（f''<0）", size=17.5, fill=C["teal"], anchor="middle")
    p1.label(0.82, -0.22, "公共水平切线 y = 0", size=17.5, fill=C["gold"], anchor="middle")
    svg.text(x + w / 2, y + 382, "拐点处切线穿过曲线（两侧凹凸相反）；f'' 不存在点也可能是拐点", size=18, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    # Right: 2x2 table of the 4 basic arc shapes (f' >0/<0 x f'' >0/<0)
    x, y, w, h = svg.card(570, y0, 514, 464, "函数作图骨架：f' 与 f'' 符号四类基本弧段", title_color=C["plum"], num="②")
    cells = [
        (0, 0, "f' > 0，f'' > 0", "递增 + 下凸（越升越快）", C["teal"], C["teal_bg"], lambda u: u ** 2),
        (1, 0, "f' > 0，f'' < 0", "递增 + 上凸（越升越慢）", C["olive"], C["olive_bg"], lambda u: math.sqrt(u)),
        (0, 1, "f' < 0，f'' > 0", "递减 + 下凸（越降越慢）", C["plum"], C["plum_bg"], lambda u: (1 - u) ** 2),
        (1, 1, "f' < 0，f'' < 0", "递减 + 上凸（越降越快）", C["rust"], C["rust_bg"], lambda u: math.sqrt(1 - u)),
    ]
    cw, ch = 226, 174
    for ci, ri, head, desc, fg, bg, fn in cells:
        bx = x + 10 + ci * (cw + 16)
        by = y + 8 + ri * (ch + 16)
        svg.rect(bx, by, cw, ch, rx=12, fill=bg, stroke=fg, stroke_width=1.6)
        svg.text(bx + cw / 2, by + 28, head, size=19, fill=fg, weight="700", anchor="middle")
        # Draw arc inside mini box
        ax0, ay0, aw, ah = bx + 38, by + 44, cw - 76, 86
        svg.rect(ax0 - 8, ay0 - 4, aw + 16, ah + 8, rx=8, fill=C["card"], stroke=C["divider"], stroke_width=1.0)
        pts = [(ax0 + aw * i / 40, ay0 + ah * (1.0 - fn(i / 40))) for i in range(41)]
        svg.polyline(pts, stroke=fg, stroke_width=3.6)
        # Chord dashed
        svg.line(pts[0][0], pts[0][1], pts[-1][0], pts[-1][1], stroke=C["muted"], stroke_width=1.6, dash="5,4")
        svg.text(bx + cw / 2, by + 158, desc, size=17, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：y = x³ 与 y = x⁴ 在原点均有 f''(0) = 0，但 x³ 在 0 两侧由上凸变下凸穿过切线，x⁴ 始终在切线上方故不是拐点。",
            "右图：列完符号表后，直接把各子区间的 (f', f'') 对应成这 4 种标准弧段顺次拼接，即可画出“神似”图像。",
        ],
    )
    return svg.render()


def gen_21_beam_can_park() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 21 讲 · 最优化问题数学模型",
        "三大经典工程建模图解：横梁、圆柱罐头与公园最优路径",
        "补齐前三个模型的几何约束图（运河与光学折射已保留原图）：消去约束变量化成一元目标函数",
        "olive",
    )

    cw = 336
    gap = 20

    # Panel 1: Beam in circular log
    x, y, w, h = svg.card(36, y0, cw, 464, "① 横梁强度最大", title_color=C["teal"])
    cx, cy, R = x + w / 2, y + 164, 108.0
    svg.circle(cx, cy, R, fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.8)
    # Optimal ratio b : h = 1 : sqrt(2), so b = 2R/sqrt(3), h = 2R*sqrt(2/3)
    b_px = 2 * R / math.sqrt(3)
    h_px = 2 * R * math.sqrt(2 / 3)
    svg.rect(cx - b_px / 2, cy - h_px / 2, b_px, h_px, fill=C["teal_bg"], stroke=C["teal"], stroke_width=2.8)
    # Diagonal = d
    svg.line(cx - b_px / 2, cy + h_px / 2, cx + b_px / 2, cy - h_px / 2, stroke=C["rust"], stroke_width=2.4, dash="6,4")
    svg.text(cx + 8, cy - 6, "直径 d", size=19, fill=C["rust"], weight="700")
    svg.text(cx, cy + h_px / 2 + 24, "底 b = d/√3", size=19, fill=C["teal"], weight="700", anchor="middle")
    svg.text(cx - b_px / 2 - 10, cy + 6, "高 h", size=19, fill=C["teal"], weight="700", anchor="end")
    svg.rect(x + 8, y + 306, w - 16, 86, rx=10, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.4)
    svg.text(x + w / 2, y + 334, "约束：b² + h² = d²", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 362, "max bh² ⇒ h : b = √2 : 1", size=18.5, fill=C["teal"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 384, "（竖放比横放更抗弯）", size=16.5, fill=C["muted"], anchor="middle")

    # Panel 2: Cylindrical can minimal surface area
    x, y, w, h = svg.card(36 + cw + gap, y0, cw, 464, "② 圆柱罐头最省料", title_color=C["olive"])
    cx, top_y = x + w / 2, y + 72
    rx_c, ry_c, ch_c = 76.0, 22.0, 152.0  # h = 2r -> ch_c = 2 * rx_c!
    # Cylinder body
    svg.rect(cx - rx_c, top_y, 2 * rx_c, ch_c, fill=C["olive_bg"], stroke="none")
    svg.line(cx - rx_c, top_y, cx - rx_c, top_y + ch_c, stroke=C["olive"], stroke_width=2.6)
    svg.line(cx + rx_c, top_y, cx + rx_c, top_y + ch_c, stroke=C["olive"], stroke_width=2.6)
    svg.ellipse(cx, top_y + ch_c, rx_c, ry_c, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.6)
    svg.ellipse(cx, top_y, rx_c, ry_c, fill=C["card"], stroke=C["olive"], stroke_width=2.6)
    # Radius arrow & Height arrow
    svg.arrow(cx, top_y, cx + rx_c, top_y, color=C["rust"], stroke_width=2.4, head_len=8, head_w=4.0)
    svg.text(cx + rx_c / 2, top_y - 10, "r", size=19, fill=C["rust"], weight="700", anchor="middle", italic=True)
    svg.arrow(cx + rx_c + 18, top_y, cx + rx_c + 18, top_y + ch_c, color=C["ink"], stroke_width=2.0, head_len=8, head_w=3.8)
    svg.arrow(cx + rx_c + 18, top_y + ch_c, cx + rx_c + 18, top_y, color=C["ink"], stroke_width=2.0, head_len=8, head_w=3.8)
    svg.text(cx + rx_c + 30, top_y + ch_c / 2 + 6, "h=2r", size=18.5, fill=C["ink"], weight="700")
    svg.text(cx, top_y + ch_c + 44, "V = πr²h = 100 cm³", size=18.5, fill=C["muted"], weight="700", anchor="middle")
    svg.rect(x + 8, y + 306, w - 16, 86, rx=10, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.4)
    svg.text(x + w / 2, y + 334, "S(r) = 2πr² + 200/r", size=18.5, fill=C["ink"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 362, "最优：r≈2.52, h = 2r ≈ 5.03", size=18, fill=C["olive"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 384, "（高等于底直径，与容积无关）", size=16.5, fill=C["muted"], anchor="middle")

    # Panel 3: Park optimal path
    x, y, w, h = svg.card(36 + 2 * (cw + gap), y0, cw, 464, "③ 公园最快路径", title_color=C["rust"])
    px0, py0, pw, ph = x + 22, y + 84, w - 44, 108  # aspect 60:20 -> stretch height slightly for readability
    # Park rectangle
    svg.rect(px0, py0, pw, ph, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.0)
    # Sidewalk strip on top
    svg.rect(px0, py0 - 18, pw, 18, fill=C["gold_bg"], stroke=C["gold"], stroke_width=1.6)
    svg.text(px0 + pw / 2, py0 - 30, "人行道（快：v₁ = 0.2 m/s）", size=17.5, fill=C["gold"], weight="700", anchor="middle")
    svg.text(px0 + pw * 0.34, py0 + ph * 0.56, "公园（慢：0.12 m/s）", size=17.5, fill=C["olive"], weight="700", anchor="middle")
    # Optimal turning point x = 45/60 = 0.75 * pw
    tx = px0 + 0.75 * pw
    svg.line(px0, py0, tx, py0, stroke=C["rust"], stroke_width=4.2)
    svg.arrow(tx, py0, px0 + pw, py0 + ph, color=C["rust"], stroke_width=3.6, head_len=10, head_w=4.4)
    svg.circle(px0, py0, 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.5)
    svg.circle(tx, py0, 5.5, fill=C["rust"], stroke=C["card"], stroke_width=1.5)
    svg.circle(px0 + pw, py0 + ph, 5.5, fill=C["plum"], stroke=C["card"], stroke_width=1.5)
    svg.text(px0, py0 + 22, "入口", size=17, fill=C["teal"], weight="700")
    svg.text(tx, py0 + 22, "x=45m", size=17.5, fill=C["rust"], weight="700", anchor="middle")
    svg.text(px0 + pw, py0 + ph + 24, "汽车站", size=17, fill=C["plum"], weight="700", anchor="end")
    svg.text(px0 + pw - 22, py0 + ph / 2 + 12, "20m", size=17, fill=C["ink"], weight="700", anchor="end")
    svg.text(px0 + pw / 2, py0 + ph + 46, "总宽 60m；斜穿 √(15²+20²) = 25m", size=17.5, fill=C["muted"], anchor="middle")

    svg.rect(x + 8, y + 306, w - 16, 86, rx=10, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.4)
    svg.text(x + w / 2, y + 334, "x=0: 527s ｜ x=60: 467s", size=17.5, fill=C["ink"], anchor="middle")
    svg.text(x + w / 2, y + 362, "最优 x=45m：仅 433s", size=19, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 384, "（与折射定律本质同源）", size=16.5, fill=C["muted"], anchor="middle")

    svg.footer_notes(
        652,
        [
            "三例共享同一建模四步：画图找等式约束 → 消元写一元目标函数 → 注明可行域端点 → 求驻点并与端点比较。",
            "公园路径中 sin α = 15/25 = 0.6 = 0.12/0.20 = v₂/v₁，恰好与本讲末节光行最速原理推出的折射定律结构一致。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_22_bisection_newton_failures() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 22 讲 · 二分法与牛顿法失效情形",
        "收敛速度对照（例 1）与牛顿迭代法的典型失效陷阱",
        "牛顿法仅具局部二阶收敛性；初值不当或遇到驻点会导致无限循环、除零中断或向外发散",
        "rust",
    )

    # Left: Log10 error comparison Bisection vs Newton on sqrt(7)
    x, y, w, h = svg.card(36, y0, 514, 464, "误差下降速度：二分法（线性）vs 牛顿法（二阶）", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        6.4,
        -17.5,
        0.5,
        xlabel="步数 k",
        ylabel="log₁₀误差",
        xticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4"), (5, "5")],
        yticks=[(0, "10⁰"), (-4, "10⁻⁴"), (-8, "10⁻⁸"), (-12, "10⁻¹²"), (-16, "10⁻¹⁶")],
        show_origin=False,
    )
    # Bisection on [2, 3]: error bound 1 / 2^k
    ks_bi = list(range(0, 7))
    eb_bi = [math.log10(0.5 ** k) for k in ks_bi]
    svg.polyline([p1.pt(k, v) for k, v in zip(ks_bi, eb_bi)], stroke=C["olive"], stroke_width=3.0, dash="6,4", clip=p1.clip)
    for k, v in zip(ks_bi, eb_bi):
        p1.dot(k, v, r=4.6, fill=C["olive"])
    # Newton on sqrt(7) starting x0 = 3
    xk = 3.0
    s7 = math.sqrt(7.0)
    ks_nw = [0]
    eb_nw = [math.log10(abs(xk - s7))]
    for k in range(1, 5):
        xk = 0.5 * (xk + 7.0 / xk)
        err = max(abs(xk - s7), 1e-16)
        ks_nw.append(k)
        eb_nw.append(math.log10(err))
    svg.polyline([p1.pt(k, v) for k, v in zip(ks_nw, eb_nw)], stroke=C["rust"], stroke_width=3.4, clip=p1.clip)
    for k, v in zip(ks_nw, eb_nw):
        p1.dot(k, v, r=5.4, fill=C["rust"])
    p1.label(4.6, -2.5, "二分法：每步减半（斜率恒定）", size=18, fill=C["olive"], anchor="middle")
    p1.label(4.2, -13.5, "牛顿法：有效数字每步翻倍", size=18.5, fill=C["rust"], anchor="middle")
    p1.label(4.0, -16.2, "4 步即达 10⁻¹⁶", dx=10, dy=-4, size=18, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "实用策略：先用二分法把根圈进小区间，再切换牛顿法加速", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Two failure plots stacked: Cycle 0 <-> 1 on x^3 - 2x + 2; Divergence on arctan x from x0=3
    x, y, w, h = svg.card(570, y0, 514, 464, "失效反例：0 ↔ 1 循环 与 arctan x 越跳越远", title_color=C["rust"], num="②")
    # Top: f(x) = x^3 - 2x + 2, cycle 0 -> 1 -> 0
    p2 = Plot2D(svg, x + 10, y + 4, w - 20, 166, -2.3, 1.8, -1.6, 3.2, xlabel="x", ylabel="y", xticks=[(-1.77, "根"), (0, "0"), (1, "1")], yticks=[(2, "2")])
    f_cyc = lambda t: t**3 - 2 * t + 2
    p2.curve(f_cyc, -2.1, 1.55, color=C["teal"], stroke_width=3.0)
    # Tangent at x=0: y = -2x + 2 -> hits x=1
    svg.line(p2.sx(0), p2.sy(2), p2.sx(1), p2.sy(0), stroke=C["rust"], stroke_width=2.4)
    svg.line(p2.sx(1), p2.sy(0), p2.sx(1), p2.sy(1), stroke=C["rust"], stroke_width=1.8, dash="4,3")
    # Tangent at x=1: y = 1 + 1*(x-1) = x -> hits x=0
    svg.line(p2.sx(1), p2.sy(1), p2.sx(0), p2.sy(0), stroke=C["plum"], stroke_width=2.4)
    svg.line(p2.sx(0), p2.sy(0), p2.sx(0), p2.sy(2), stroke=C["plum"], stroke_width=1.8, dash="4,3")
    p2.dot(0, 2, r=4.8, fill=C["rust"])
    p2.dot(1, 1, r=4.8, fill=C["plum"])
    p2.dot(-1.769, 0, r=5.0, fill=C["olive"])
    p2.label(-1.55, 2.35, "x³−2x+2：0→1→0 循环", size=17.5, fill=C["rust"])

    # Bottom: f(x) = arctan x from x0 = 2.0 -> x1 = 2 - 5*atan(2) ≈ -3.536 (shows divergence cleanly!)
    p3 = Plot2D(svg, x + 10, y + 190, w - 20, 166, -5.2, 4.2, -1.65, 1.65, xlabel="x", ylabel="y", xticks=[(-3.5, "x₁"), (0, "0"), (2.0, "x₀")], yticks=[(-1.5, "−π/2"), (1.5, "π/2")])
    p3.curve(math.atan, -5.0, 4.0, color=C["teal"], stroke_width=3.0)
    x0_a = 2.0
    y0_a = math.atan(x0_a)
    k0_a = 1.0 / (1 + x0_a * x0_a)  # 0.2
    x1_a = x0_a - y0_a / k0_a  # -3.536
    svg.line(p3.sx(x0_a), p3.sy(y0_a), p3.sx(x1_a), p3.sy(0), stroke=C["rust"], stroke_width=2.4)
    p3.vline(x0_a, 0, y0_a, color=C["muted"], width=1.4)
    p3.dot(x0_a, y0_a, r=4.8, fill=C["rust"])
    p3.dot(x1_a, 0, r=5.2, fill=C["rust"])
    p3.label(-2.7, 1.12, "arctan x 初值过远：甩至 x₁≈−3.54", size=16.5, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 382, "另须防 f'(xₖ) = 0（水平切线无交点）与重根退化为线性收敛", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：纵轴为误差对数；二分法呈直线（每 3.3 步多 1 位精度），牛顿法向下剧烈弯曲，有效数字翻倍增长。",
            "右图：定理中的单调、定凸与 f(x₀)f''(x₀) > 0 共同排除了循环、跨根甩飞与水平切线三种陷阱。",
        ],
        accent=C["rust"],
    )
    return svg.render()


def gen_23_antideriv_trigsub() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 23 讲 · 原函数族与三角换元回代",
        "积分曲线族 F(x)+C（例 8）与三大无理根式直角三角形回代",
        "左图：不定积分是一族竖直平移曲线，定一点即确定唯一 C；右图：直角三角形让三角换元回代零失误",
        "teal",
    )

    # Left: Antiderivative family x^3/3 + C and Example 8 through (3, 2) -> C = -7
    x, y, w, h = svg.card(36, y0, 490, 464, "例 8：斜率 y' = x² 的曲线族过点 (3, 2)", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.5,
        3.8,
        -10.0,
        12.0,
        xlabel="x",
        ylabel="y",
        xticks=[(-2, "−2"), (1, "1"), (3, "3")],
        yticks=[(-7, "−7"), (2, "2"), (9, "9")],
    )
    for c_val in [-11, -3, 1, 5]:
        p1.curve(lambda t, c=c_val: t**3 / 3 + c, -2.4, 3.6, color=C["teal_bd"], stroke_width=2.0)
    # Highlight C = -7 passing through (3, 2)
    p1.curve(lambda t: t**3 / 3 - 7, -2.4, 3.6, color=C["rust"], stroke_width=3.6)
    p1.dot(3.0, 2.0, r=6.0, fill=C["rust"])
    p1.dot(0.0, -7.0, r=4.8, fill=C["rust"])
    p1.label(3.0, 2.0, "定点 (3, 2) ⇒ C = −7", dx=-10, dy=-14, size=18, fill=C["rust"], anchor="end")
    p1.label(2.15, 9.5, "平行平移族 x³/3 + C", size=18, fill=C["teal"], anchor="middle")
    p1.label(0.15, -7.2, "截距 −7", size=17.5, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "同横坐标处切线互相平行；注意 ∫dx/x = ln|x|+C 须分正负区间", size=17.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    # Right: Three right triangles for trig substitution
    x, y, w, h = svg.card(546, y0, 538, 464, "第二类换元（例 7、例 8）：三类根式回代三角形", title_color=C["olive"], num="②")
    tris = [
        ("① √(a² − x²)", "令 x = a sin t", "斜边 a", "对边 x", "邻边 √(a²−x²)", "cos t = √(a²−x²)/a", C["teal"], C["teal_bg"]),
        ("② √(x² + a²)", "令 x = a tan t", "斜边 √(x²+a²)", "对边 x", "邻边 a", "sec t = √(x²+a²)/a", C["olive"], C["olive_bg"]),
        ("③ √(x² − a²)", "令 x = a sec t", "斜边 x", "对边 √(x²−a²)", "邻边 a", "tan t = √(x²−a²)/a", C["rust"], C["rust_bg"]),
    ]
    for i, (head, sub, hyp, opp, adj, back, fg, bg) in enumerate(tris):
        ry = y + 8 + i * 124
        svg.rect(x + 10, ry, w - 20, 112, rx=12, fill=bg, stroke=fg, stroke_width=1.6)
        # Draw right triangle on left side of row
        tx0, ty0 = x + 82, ry + 86
        tx1, ty1 = x + 178, ry + 86
        tx2, ty2 = x + 178, ry + 26
        svg.polygon([(tx0, ty0), (tx1, ty1), (tx2, ty2)], fill=C["card"], stroke=fg, stroke_width=2.4)
        svg.rect(tx1 - 11, ty1 - 11, 11, 11, fill="none", stroke=fg, stroke_width=1.6)
        svg.text(tx0 + 24, ty0 - 6, "t", size=17.5, fill=fg, weight="700", italic=True)
        # Edge labels
        svg.text((tx0 + tx2) / 2 - 10, (ty0 + ty2) / 2 - 8, hyp.replace("斜边 ", ""), size=15.5, fill=C["ink"], weight="700", anchor="end")
        svg.text(tx1 + 7, (ty1 + ty2) / 2 + 5, opp.replace("对边 ", ""), size=15.5, fill=fg, weight="700")
        svg.text((tx0 + tx1) / 2, ty0 + 18, adj.replace("邻边 ", ""), size=15.5, fill=C["muted"], weight="700", anchor="middle")
        # Text specs on right side
        rx_t = x + 266
        svg.text(rx_t, ry + 32, f"{head}  {sub}", size=18, fill=fg, weight="700", max_width=w - 300)
        svg.text(rx_t, ry + 62, "按三角形边比直接回代：", size=16.5, fill=C["muted"])
        svg.text(rx_t, ry + 90, back, size=18, fill=C["ink"], weight="700", math_font=True, max_width=w - 282)

    svg.footer_notes(
        652,
        [
            "左图：同一被积函数的所有原函数仅差竖直平移常数 C；给出初值条件 (3,2) 即锁定唯一曲线 y = x³/3 − 7。",
            "右图：做完三角换元积出关于 t 的结果后，直接按对应直角三角形读出 sin t、cos t、tan t、sec t 回代，无需死背反三角恒等式。",
        ],
    )
    return svg.render()


def gen_23_strategy_map() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 23 讲 · 不定积分方法总图",
        "四大不定积分方法的识别特征与决策路线",
        "先看能否凑微分，再辨结构选第二类换元、分部积分或有理函数拆项，避开“积不出”死胡同",
        "plum",
    )

    # Top entry banner
    svg.rect(280, y0, 560, 52, rx=14, fill=C["slate_bg"], stroke=C["slate"], stroke_width=2.0)
    svg.text(560, y0 + 34, "目标：∫ f(x) dx  （先代数/三角变形，对照基本积分表）", size=20, fill=C["slate"], weight="700", anchor="middle")

    # 4 columns below
    cols = [
        ("① 第一类换元", "凑微分", C["teal"], C["teal_bg"], C["teal_bd"], [
            "特征：f(g(x))·g'(x)",
            "把 g'(x)dx 凑成 d(g(x))",
            "例：tan x → −d(cos x)/cos x",
            "例：sec x 乘 (sec+tan)",
            "优先试，步骤最省！",
        ]),
        ("② 第二类换元", "去根号", C["olive"], C["olive_bg"], C["olive_bd"], [
            "特征：含根式或高次幂",
            "简单根式：t = √(ax+b)",
            "二次根式：sin/tan/sec",
            "含 x²√(1+x²)：倒代换 1/t",
            "积完别忘画三角形回代",
        ]),
        ("③ 分部积分", "∫u dv = uv−∫v du", C["rust"], C["rust_bg"], C["rust_bd"], [
            "特征：两类不同函数相乘",
            "选 u 顺序：反 对 幂 指 三",
            "幂×指/三：u 选幂降次",
            "幂×反/对：u 选反/对消去",
            "eˣsin x：两次分部循环解 I",
        ]),
        ("④ 有理与三角", "化有理分式", C["plum"], C["plum_bg"], C["plum_bd"], [
            "假分式 → 多项式 + 真分式",
            "部分分式拆一次/二次因子",
            "异次根式：令 x = tᴸᶜᴹ",
            "三角有理式：优先凑 sin/cos",
            "兜底：万能代换 t = tan(x/2)",
        ]),
    ]
    cw, gap = 248, 18
    cy = y0 + 82
    for i, (t1, t2, fg, bg, bd, lines) in enumerate(cols):
        cx = 36 + i * (cw + gap)
        # Connector from top banner
        svg.arrow(380 + i * 120, y0 + 52, cx + cw / 2, cy - 4, color=fg, stroke_width=2.2, head_len=8, head_w=4.0)
        svg.rect(cx, cy, cw, 316, rx=14, fill=C["card"], stroke=bd, stroke_width=1.8)
        svg.rect(cx, cy, cw, 66, rx=14, fill=bg, stroke="none")
        svg.text(cx + cw / 2, cy + 30, t1, size=21, fill=fg, weight="700", anchor="middle")
        svg.text(cx + cw / 2, cy + 56, t2, size=17.5, fill=C["muted"], weight="700", anchor="middle")
        for j, ln in enumerate(lines):
            svg.text(cx + 14, cy + 104 + j * 42, f"• {ln}", size=17.5, fill=C["ink"], max_width=cw - 24)

    # Bottom warning strip about non-elementary integrals
    wy = cy + 332
    svg.rect(36, wy, 1048, 52, rx=12, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.5)
    svg.text(560, wy + 33, "重要提醒：e^(−x²)、sin x / x、1 / ln x、√(1+x³) 等原函数存在但“积不出”初等表达式，切勿盲目硬算！", size=19, fill=C["rust"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "分部积分口诀“反对幂指三”指越靠前的函数越优先当作 u（因为求导后简化或降次），越靠后的越优先凑进 dv。",
            "万能代换 t = tan(x/2) 虽能把任意三角有理式化为有理函数，但常升高次数；能靠奇偶对称直接凑 sin x、cos x 或 tan x 时应优先用之。",
        ],
        accent=C["plum"],
    )
    return svg.render()


PART2_GENERATORS = {
    "11-secant-to-tangent-and-parabola.svg": gen_11_secant_parabola,
    "11-inverse-and-chain-rule.svg": gen_11_inverse_chain,
    "12-delta-y-vs-dy.svg": gen_12_delta_y_vs_dy,
    "12-non-differentiable-taxonomy.svg": gen_12_nondiff_taxonomy,
    "13-cycloid-and-cardioid.svg": gen_13_cycloid_cardioid,
    "13-related-rates-cone.svg": gen_13_related_rates_cone,
    "14-trig-phase-and-leibniz.svg": gen_14_trig_leibniz,
    "14-second-diff-non-invariance.svg": gen_14_second_diff,
    "15-cauchy-mvt-geometry.svg": gen_15_cauchy_mvt,
    "16-taylor-poly-approximation.svg": gen_16_taylor_peano,
    "17-lagrange-remainder-and-ex8.svg": gen_17_lagrange_ex8,
    "18-extrema-vs-global-max.svg": gen_18_extrema_global,
    "18-canal-trapezoid.svg": gen_18_canal_trapezoid,
    "19-convexity-chord-slopes.svg": gen_19_convexity_chords,
    "19-jensen-and-young.svg": gen_19_jensen_young,
    "20-inflection-and-four-arcs.svg": gen_20_inflection_arcs,
    "21-beam-can-and-park-path.svg": gen_21_beam_can_park,
    "22-bisection-and-newton-failures.svg": gen_22_bisection_newton_failures,
    "23-antiderivative-family-and-trig-sub.svg": gen_23_antideriv_trigsub,
    "23-integration-strategy-map.svg": gen_23_strategy_map,
}

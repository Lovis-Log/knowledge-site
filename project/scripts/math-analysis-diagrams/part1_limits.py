"""Part 1 SVG generators: Lectures 00–10 (Sets, Functions, Limits, Continuity, Review)."""

from __future__ import annotations

import math
from svg_core import C, Plot2D, SvgCanvas, fmt


def gen_00_two_pillars() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 0 讲 · 课程总览",
        "微积分的两大基本问题：统一于极限思想",
        "局部变化率（割线极限 → 切线斜率）与整体累积量（矩形和极限 → 曲边面积）",
        "teal",
    )

    # Left card: Secant -> Tangent
    x, y, w, h = svg.card(36, y0, 514, 464, "问题一：曲线切线斜率（微分）", title_color=C["teal"], num="①")
    p1 = Plot2D(svg, x + 6, y + 6, w - 12, 330, -0.3, 3.3, -0.4, 4.4, xlabel="x", ylabel="y", show_grid=False)
    f = lambda t: 0.35 * t * t + 0.5
    p1.curve(f, 0.0, 3.1, color=C["teal"], stroke_width=3.2)
    x0 = 1.1
    y_0 = f(x0)
    k_tan = 0.7 * x0
    # Secants from x = 2.6 and x = 1.9
    for xv, col, lbl, dy in [(2.6, C["gold"], "割线 1", -12), (1.85, C["plum"], "割线 2", -12)]:
        yv = f(xv)
        slope = (yv - y_0) / (xv - x0)
        p1.curve(lambda t, s=slope: y_0 + s * (t - x0), 0.2, 3.0, color=col, stroke_width=2.0, dash="6,4")
        p1.dot(xv, yv, r=4.8, fill=col)
    # Tangent at x0
    p1.curve(lambda t: y_0 + k_tan * (t - x0), 0.0, 3.0, color=C["rust"], stroke_width=3.0)
    p1.dot(x0, y_0, r=5.6, fill=C["rust"])
    p1.vline(x0, 0, y_0, color=C["muted"], width=1.4)
    p1.vline(2.6, 0, f(2.6), color=C["gold"], width=1.4)
    p1.label(x0, 0, "x₀", dy=22, anchor="middle", size=19, fill=C["rust"])
    p1.label(2.6, 0, "x", dy=22, anchor="middle", size=19, fill=C["gold"])
    p1.label(2.55, f(2.55), "Q(x, f(x))", dx=-12, dy=-12, anchor="end", size=19, fill=C["gold"])
    p1.label(x0, y_0, "P(x₀, f(x₀))", dx=-8, dy=-14, anchor="end", size=19, fill=C["rust"])
    p1.label(2.8, y_0 + k_tan * (2.8 - x0), "切线", dx=-4, dy=22, anchor="end", size=20, fill=C["rust"])
    # Curved arrow Q -> P
    svg.text(x + w / 2, y + 368, "k = lim(x→x₀) [f(x) − f(x₀)] / (x − x₀)", size=22, fill=C["ink"], weight="700", anchor="middle", math_font=True)

    # Right card: Riemann rectangles -> Area
    x, y, w, h = svg.card(570, y0, 514, 464, "问题二：曲边梯形面积（积分）", title_color=C["olive"], num="②")
    p2 = Plot2D(svg, x + 6, y + 6, w - 12, 330, -0.3, 3.4, -0.3, 3.6, xlabel="x", ylabel="y", show_grid=False)
    g = lambda t: 0.25 * (t - 1.5) ** 2 + 1.0 + 0.45 * math.sin(1.2 * t)
    a_v, b_v = 0.4, 2.9
    p2.shade_between(g, lambda t: 0.0, a_v, b_v, fill=C["olive_bg"], opacity=0.55)
    n_rect = 8
    dx_v = (b_v - a_v) / n_rect
    for i in range(n_rect):
        xl = a_v + i * dx_v
        xm = xl + dx_v * 0.5
        hm = g(xm)
        px1, py1 = p2.pt(xl, hm)
        px2, py2 = p2.pt(xl + dx_v, 0.0)
        svg.rect(px1, py1, px2 - px1, py2 - py1, fill=C["teal_bg"], stroke=C["teal"], stroke_width=1.5, opacity=0.65, clip=p2.clip)
    p2.curve(g, 0.1, 3.2, color=C["olive"], stroke_width=3.2)
    p2.label(a_v, 0, "a", dy=22, anchor="middle", size=19, fill=C["ink"])
    p2.label(b_v, 0, "b", dy=22, anchor="middle", size=19, fill=C["ink"])
    p2.label(1.75, 2.55, "y = f(x)", size=21, fill=C["olive"], anchor="middle")
    p2.label(1.65, 0.65, "分割越细，和越准", size=19, fill=C["teal"], anchor="middle")
    svg.text(x + w / 2, y + 368, "S = lim(λ→0) Σ f(ξᵢ) Δxᵢ = ∫ₐᵇ f(x) dx", size=22, fill=C["ink"], weight="700", anchor="middle", math_font=True)

    svg.footer_notes(
        652,
        [
            "微分把区间缩到一点（x → x₀），用割线斜率的极限刻画瞬时变化率。",
            "积分把整体拆成无穷多细条（λ → 0），用矩形面积之和的极限刻画总累积量；两者互为逆运算。",
        ],
    )
    return svg.render()


def gen_01_set_ops_cartesian() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 1 讲 · 集合与实数集",
        "摩根对偶律与实区间笛卡尔乘积",
        "补集把“并”与“交”互换；两个一维区间的笛卡尔乘积形成二维平面矩形",
        "teal",
    )

    # Left card: De Morgan Venn comparison
    x, y, w, h = svg.card(36, y0, 514, 464, "摩根对偶律：(A∪B)ᶜ = Aᶜ∩Bᶜ", title_color=C["teal"], num="①")
    # Universe box 1: (A U B)^c
    ux, uy, uw, uh = x + 16, y + 10, w - 32, 162
    svg.rect(ux, uy, uw, uh, rx=10, fill=C["teal_bg"], stroke=C["teal"], stroke_width=1.8)
    svg.circle(ux + uw * 0.40, uy + uh * 0.54, 52, fill=C["card"], stroke=C["ink"], stroke_width=2.2)
    svg.circle(ux + uw * 0.60, uy + uh * 0.54, 52, fill=C["card"], stroke=C["ink"], stroke_width=2.2)
    svg.text(ux + 14, uy + 28, "全集 U（阴影 = (A∪B)ᶜ = Aᶜ∩Bᶜ）", size=19, fill=C["teal"], weight="700")
    svg.text(ux + uw * 0.34, uy + uh * 0.58, "A", size=22, fill=C["ink"], weight="700", anchor="middle")
    svg.text(ux + uw * 0.66, uy + uh * 0.58, "B", size=22, fill=C["ink"], weight="700", anchor="middle")

    # Universe box 2: (A ∩ B)^c = A^c U B^c
    uy2 = y + 190
    svg.rect(ux, uy2, uw, uh, rx=10, fill=C["rust_bg"], stroke=C["rust"], stroke_width=1.8)
    cx1, cx2, cy2, rr = ux + uw * 0.40, ux + uw * 0.60, uy2 + uh * 0.55, 52.0
    # Draw lens intersection white using clipPath
    c_lens = svg.add_clip(0, 0, 1120, 820)
    # Exact lens path between two circles of radius 52 separated by d = uw*0.20
    d_sep = cx2 - cx1
    half_d = d_sep / 2.0
    dy_l = math.sqrt(max(0.0, rr * rr - half_d * half_d))
    mx = (cx1 + cx2) / 2.0
    lens_d = (
        f"M {fmt(mx)} {fmt(cy2 - dy_l)} "
        f"A {fmt(rr)} {fmt(rr)} 0 0 1 {fmt(mx)} {fmt(cy2 + dy_l)} "
        f"A {fmt(rr)} {fmt(rr)} 0 0 1 {fmt(mx)} {fmt(cy2 - dy_l)} Z"
    )
    svg.circle(cx1, cy2, rr, fill="none", stroke=C["ink"], stroke_width=2.2)
    svg.circle(cx2, cy2, rr, fill="none", stroke=C["ink"], stroke_width=2.2)
    svg.path(lens_d, fill=C["card"], stroke=C["ink"], stroke_width=2.2)
    svg.text(ux + 14, uy2 + 28, "全集 U（阴影 = (A∩B)ᶜ = Aᶜ∪Bᶜ）", size=19, fill=C["rust"], weight="700")
    svg.text(cx1 - 24, cy2 + 7, "A", size=22, fill=C["ink"], weight="700", anchor="middle")
    svg.text(cx2 + 24, cy2 + 7, "B", size=22, fill=C["ink"], weight="700", anchor="middle")
    svg.text(mx, cy2 + 6, "A∩B", size=16, fill=C["muted"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 382, "记忆口诀：取补时“并变交，交变并”", size=21, fill=C["ink"], weight="700", anchor="middle")

    # Right card: Cartesian product [a,b] x [c,d]
    x, y, w, h = svg.card(570, y0, 514, 464, "笛卡尔乘积：A×B 与顺序不可交换", title_color=C["olive"], num="②")
    p = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.4,
        4.6,
        -0.4,
        4.2,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4")],
        yticks=[(1, "1"), (2, "2"), (3, "3")],
    )
    # A = [1, 3], B = [0.8, 2.2] -> A x B
    px1, py1 = p.pt(1.0, 2.2)
    px2, py2 = p.pt(3.0, 0.8)
    svg.rect(px1, py1, px2 - px1, py2 - py1, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.6, opacity=0.8, clip=p.clip)
    # B x A = [0.8, 2.2] x [1, 3]
    qx1, qy1 = p.pt(0.8, 3.0)
    qx2, qy2 = p.pt(2.2, 1.0)
    svg.rect(qx1, qy1, qx2 - qx1, qy2 - qy1, fill=C["rust_bg"], stroke=C["rust"], stroke_width=2.4, dash="6,4", opacity=0.55, clip=p.clip)
    # Highlight intervals on axes
    svg.line(p.sx(1.0), p.sy(0), p.sx(3.0), p.sy(0), stroke=C["olive"], stroke_width=6.0)
    svg.line(p.sx(0), p.sy(0.8), p.sx(0), p.sy(2.2), stroke=C["teal"], stroke_width=6.0)
    p.dot(2.6, 1.5, r=5.2, fill=C["olive"])
    p.label(2.6, 1.5, "(x, y)∈A×B", dx=8, dy=-10, size=19, fill=C["olive"])
    p.label(1.5, 2.65, "B×A", size=20, fill=C["rust"], anchor="middle")
    p.label(2.6, 1.05, "A×B", size=20, fill=C["olive"], anchor="middle")
    svg.text(x + w / 2, y + 382, "有序对 (x,y) ≠ (y,x) ⇒ 一般 A×B ≠ B×A", size=21, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图对比两种阴影区域：补集运算对任意集合族同样成立，即 (∪Aᵢ)ᶜ = ∩Aᵢᶜ、(∩Aᵢ)ᶜ = ∪Aᵢᶜ。",
            "右图取 A=[1,3]、B=[0.8,2.2]：实线矩形为 A×B，虚线矩形为 B×A，直观看到笛卡尔乘积不满足交换律。",
        ],
    )
    return svg.render()


def gen_02_injective_surjective_bijective() -> str:
    svg = SvgCanvas(1120, 800)
    y0 = svg.header(
        "第 2 讲 · 映射与函数",
        "单射、满射与双射（逆映射存在条件）",
        "看“像是否撞车”判单射，看“目标集有无落空”判满射；二者兼备才是双射",
        "teal",
    )

    panels = [
        (
            "① 单射（不撞车，可落空）",
            C["teal"],
            [("1", 0), ("2", 1), ("3", 2)],
            ["a", "b", "c", "d"],
            [(0, 0), (1, 1), (2, 3)],
            "不同原像 → 不同像；c 无原像",
        ),
        (
            "② 满射（无落空，可撞车）",
            C["rust"],
            [("1", 0), ("2", 1), ("3", 2), ("4", 3)],
            ["a", "b", "c"],
            [(0, 0), (1, 1), (2, 1), (3, 2)],
            "每个 y∈Y 都有原像；2,3 撞到 b",
        ),
        (
            "③ 双射（一一对应，可逆）",
            C["olive"],
            [("1", 0), ("2", 1), ("3", 2)],
            ["a", "b", "c"],
            [(0, 1), (1, 0), (2, 2)],
            "既是单射又是满射 ⇔ 逆映射 f⁻¹ 存在",
        ),
    ]

    cw = 336
    gap = 20
    for idx, (title, col, xs, ys, edges, foot) in enumerate(panels):
        cx = 36 + idx * (cw + gap)
        x, y, w, h = svg.card(cx, y0, cw, 446, title, title_color=col)
        lx, rx = x + 64, x + w - 64
        svg.ellipse(lx, y + 178, 48, 132, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=2.0)
        svg.ellipse(rx, y + 178, 48, 132, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=2.0)
        svg.text(lx, y + 32, "定义域 X", size=20, fill=C["slate"], weight="700", anchor="middle")
        svg.text(rx, y + 32, "到达域 Y", size=20, fill=C["gold"], weight="700", anchor="middle")

        x_pos = []
        for i, (lbl, _) in enumerate(xs):
            py = y + 92 + i * (172 / max(1, len(xs) - 1))
            x_pos.append((lx, py))
        y_pos = []
        for j, lbl in enumerate(ys):
            py = y + 92 + j * (172 / max(1, len(ys) - 1))
            y_pos.append((rx, py))

        for u, v in edges:
            x1, y1 = x_pos[u]
            x2, y2 = y_pos[v]
            svg.arrow(x1 + 14, y1, x2 - 14, y2, color=col, stroke_width=2.6, head_len=10, head_w=4.4)

        for i, (lbl, _) in enumerate(xs):
            px, py = x_pos[i]
            svg.circle(px, py, 14, fill=C["card"], stroke=C["slate"], stroke_width=2.2)
            svg.text(px, py + 7, lbl, size=19, fill=C["ink"], weight="700", anchor="middle")

        hit_y = {v for _, v in edges}
        for j, lbl in enumerate(ys):
            px, py = y_pos[j]
            missed = j not in hit_y
            svg.circle(px, py, 14, fill=C["rust_bg"] if missed else C["card"], stroke=C["rust"] if missed else C["gold"], stroke_width=2.2)
            svg.text(px, py + 7, lbl, size=19, fill=C["rust"] if missed else C["ink"], weight="700", anchor="middle")
            if missed:
                svg.text(px + 20, py + 6, "空", size=17, fill=C["rust"], weight="700")

        svg.text(x + w / 2, y + 356, foot, size=19, fill=C["ink"], weight="700", anchor="middle", max_width=w - 8)

    svg.footer_notes(
        634,
        [
            "函数“一个 x 只对应一个 y”是映射的底线；单射额外要求“一个 y 至多对应一个 x”（箭头不汇合）。",
            "满射要求 f(X)=Y（目标集无空点）；只有双射反过来画箭头时仍满足“每个 y 唯一对应一个 x”，故存在逆映射 f⁻¹。",
        ],
    )
    return svg.render()


def gen_03_inverse_trig() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 3 讲 · 基本初等函数",
        "反三角函数的主值区间与图像特征",
        "为保证反函数单值，人为截定单调主值区间：arcsin/arctan 在 (−π/2, π/2)，arccos/arccot 在 (0, π)",
        "teal",
    )

    # Left: arcsin & arccos on [-1, 1]
    x, y, w, h = svg.card(36, y0, 514, 464, "y = arcsin x 与 y = arccos x", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.35,
        1.35,
        -2.0,
        3.6,
        xlabel="x",
        ylabel="y",
        xticks=[(-1, "−1"), (1, "1")],
        yticks=[(-math.pi / 2, "−π/2"), (math.pi / 2, "π/2"), (math.pi, "π")],
    )
    p1.hline(math.pi / 2, -1.3, 1.3, color=C["muted"], width=1.2)
    p1.hline(-math.pi / 2, -1.3, 1.3, color=C["muted"], width=1.2)
    p1.hline(math.pi, -1.3, 1.3, color=C["muted"], width=1.2)
    p1.vline(-1, -1.8, 3.3, color=C["divider"], width=1.2)
    p1.vline(1, -1.8, 3.3, color=C["divider"], width=1.2)
    p1.curve(lambda t: math.asin(t), -1.0, 1.0, samples=200, color=C["teal"], stroke_width=3.2)
    p1.curve(lambda t: math.acos(t), -1.0, 1.0, samples=200, color=C["rust"], stroke_width=3.2)
    for xv, yv, col in [(-1, -math.pi / 2, C["teal"]), (1, math.pi / 2, C["teal"]), (-1, math.pi, C["rust"]), (1, 0, C["rust"]), (0, math.pi / 2, C["rust"])]:
        p1.dot(xv, yv, r=4.8, fill=col)
    p1.label(0.62, math.asin(0.62), "y = arcsin x", dx=-10, dy=-18, size=20, fill=C["teal"], anchor="end")
    p1.label(-0.55, math.acos(-0.55), "y = arccos x", dx=10, dy=-12, size=20, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "定义域 [−1, 1]；恒等式：arcsin x + arccos x = π/2", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: arctan & arccot on R
    x, y, w, h = svg.card(570, y0, 514, 464, "y = arctan x 与 y = arccot x", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -5.5,
        5.5,
        -2.0,
        3.6,
        xlabel="x",
        ylabel="y",
        xticks=[(-4, "−4"), (-2, "−2"), (2, "2"), (4, "4")],
        yticks=[(-math.pi / 2, "−π/2"), (math.pi / 2, "π/2"), (math.pi, "π")],
    )
    p2.hline(math.pi / 2, -5.4, 5.4, color=C["olive"], width=1.6, dash="6,4")
    p2.hline(-math.pi / 2, -5.4, 5.4, color=C["olive"], width=1.6, dash="6,4")
    p2.hline(math.pi, -5.4, 5.4, color=C["plum"], width=1.6, dash="6,4")
    p2.curve(lambda t: math.atan(t), -5.4, 5.4, samples=220, color=C["olive"], stroke_width=3.2)
    p2.curve(lambda t: math.pi / 2 - math.atan(t), -5.4, 5.4, samples=220, color=C["plum"], stroke_width=3.2)
    p2.dot(0, 0, r=4.6, fill=C["olive"])
    p2.dot(0, math.pi / 2, r=4.6, fill=C["plum"])
    p2.label(2.2, math.atan(2.2), "y = arctan x", dx=0, dy=26, size=20, fill=C["olive"])
    p2.label(-3.8, math.pi / 2 - math.atan(-3.8), "y = arccot x", dx=0, dy=-12, size=20, fill=C["plum"])
    svg.text(x + w / 2, y + 382, "定义域 R；水平渐近线 y = ±π/2（arctan）与 y = 0, π（arccot）", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "读值域边界：arcsin 与 arctan 均为奇函数，关于原点对称；arccos 与 arccot 均严格递减且值域非负。",
            "求极限时特别留意 arctan(+∞) = π/2、arctan(−∞) = −π/2，左右趋于不同的水平渐近线。",
        ],
    )
    return svg.render()


def gen_03_hyperbolic() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 3 讲 · 双曲函数",
        "双曲函数 sinh x、cosh x、tanh x 与指数包络",
        "由 eˣ 与 e⁻ˣ 的奇偶分解构成：cosh x ≥ 1 为悬链线，tanh x 被水平渐近线 y = ±1 夹住",
        "plum",
    )

    # Left: sinh and cosh with envelopes
    x, y, w, h = svg.card(36, y0, 514, 464, "sinh x、cosh x 与 ±½eˣ 渐近线", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.6,
        2.6,
        -3.8,
        4.6,
        xlabel="x",
        ylabel="y",
        xticks=[(-2, "−2"), (-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(-3, "−3"), (-1, "−1"), (1, "1"), (3, "3")],
    )
    p1.curve(lambda t: 0.5 * math.exp(t), -2.5, 2.3, color=C["muted"], stroke_width=1.6, dash="5,4")
    p1.curve(lambda t: 0.5 * math.exp(-t), -2.3, 2.5, color=C["muted"], stroke_width=1.6, dash="5,4")
    p1.curve(lambda t: -0.5 * math.exp(-t), -2.3, 2.5, color=C["muted"], stroke_width=1.4, dash="3,4")
    p1.curve(lambda t: math.cosh(t), -2.25, 2.25, color=C["rust"], stroke_width=3.2)
    p1.curve(lambda t: math.sinh(t), -2.15, 2.15, color=C["teal"], stroke_width=3.2)
    p1.dot(0, 1, r=5.0, fill=C["rust"])
    p1.dot(0, 0, r=5.0, fill=C["teal"])
    p1.label(-1.6, math.cosh(-1.6), "y = cosh x", dx=-4, dy=-12, size=20, fill=C["rust"], anchor="start")
    p1.label(1.35, math.sinh(1.35), "y = sinh x", dx=6, dy=20, size=20, fill=C["teal"])
    p1.label(1.9, 0.5 * math.exp(1.9), "½eˣ", dx=-6, dy=-10, size=18, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "cosh x 偶函数且 ≥ 1；sinh x 奇函数且严格递增", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: tanh x + identity
    x, y, w, h = svg.card(570, y0, 514, 464, "y = tanh x = sinh x / cosh x", title_color=C["plum"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -4.2,
        4.2,
        -1.55,
        1.55,
        xlabel="x",
        ylabel="y",
        xticks=[(-3, "−3"), (-1, "−1"), (1, "1"), (3, "3")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    p2.hline(1.0, -4.1, 4.1, color=C["rust"], width=1.8, dash="6,4")
    p2.hline(-1.0, -4.1, 4.1, color=C["rust"], width=1.8, dash="6,4")
    p2.curve(lambda t: t, -1.35, 1.35, color=C["gold"], stroke_width=1.8, dash="5,4")
    p2.curve(lambda t: math.tanh(t), -4.1, 4.1, color=C["plum"], stroke_width=3.4)
    p2.dot(0, 0, r=5.0, fill=C["plum"])
    p2.label(2.5, math.tanh(2.5), "y = tanh x", dx=0, dy=28, size=20, fill=C["plum"], anchor="middle")
    p2.label(-1.1, -1.12, "切线 y = x", dx=-6, dy=0, size=19, fill=C["gold"], anchor="end")
    p2.label(-3.9, 1.0, "y = 1", dy=-10, size=19, fill=C["rust"])
    p2.label(3.9, -1.0, "y = −1", dy=22, size=19, fill=C["rust"], anchor="end")
    svg.text(x + w / 2, y + 382, "核心恒等式：cosh²x − sinh²x = 1，|tanh x| < 1", size=20, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "任意函数可拆为偶部与奇部，eˣ = cosh x + sinh x 正是指数函数的偶奇分解；当 x→+∞ 时两者都贴近 ½eˣ。",
            "双曲正切 tanh x 在原点切线斜率为 1（等价于 x），两端趋于 ±1，常作平滑阶跃与积分换元工具。",
        ],
        accent=C["plum"],
    )
    return svg.render()


def gen_04_epsilon_n_strip() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 4 讲 · 数列与数列极限",
        "数列极限的 ε–N 带状几何意义（对照发散数列）",
        "先定精度带 (a−ε, a+ε)，再找门限 N：n > N 之后所有点永久落入带内，前面有限项无关紧要",
        "teal",
    )

    # Left: Convergent example x_n = (n^2 - n + 2)/(3n^2 + 2n - 4) -> 1/3
    x, y, w, h = svg.card(36, y0, 610, 464, "收敛：例 1 中 xₙ = (n²−n+2)/(3n²+2n−4) → 1/3", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 10,
        y + 8,
        w - 20,
        340,
        0,
        21,
        0.15,
        0.52,
        xlabel="n",
        ylabel="xₙ",
        xticks=[(3, "3"), (6, "6"), (9, "9"), (12, "12"), (15, "15"), (18, "18")],
        yticks=[(0.2, "0.2"), (1 / 3, "1/3"), (0.45, "0.45")],
        show_origin=False,
    )
    a_lim = 1.0 / 3.0
    eps = 0.05
    # Epsilon band
    bx1, by1 = p1.pt(0, a_lim + eps)
    bx2, by2 = p1.pt(21, a_lim - eps)
    svg.rect(bx1, by1, bx2 - bx1, by2 - by1, fill=C["teal_bg"], stroke="none", opacity=0.72, clip=p1.clip)
    p1.hline(a_lim, 0, 21, color=C["teal"], width=2.2, dash="7,4")
    p1.hline(a_lim + eps, 0, 21, color=C["teal_bd"], width=1.6, dash="4,4")
    p1.hline(a_lim - eps, 0, 21, color=C["teal_bd"], width=1.6, dash="4,4")

    # Compute exact terms for n = 2..20 (note n=1 gives (1-1+2)/(3+2-4)=2, outside plot; n>=2 fits nicely)
    # Wait: let's check n=2: (4-2+2)/(12+4-4)=4/12=1/3; n=3: (9-3+2)/(27+6-4)=8/29=0.2759; n=4: 14/52=0.2692; n=5: 22/81=0.2716;
    # n=6: 32/116=0.2759; n=7: 44/157=0.2803; n=8: 58/204=0.2843; n=9: 74/257=0.2879 > 0.2833!
    # So for eps = 0.05, a - eps = 0.28333, and n >= 8 (x_8 = 0.2843 > 0.2833) is inside!
    # The proof's safe threshold N = max(2, floor(5/(9*0.05))+1) = 12!
    n_thresh = 11
    p1.vline(n_thresh, 0.15, 0.52, color=C["rust"], width=2.2, dash="6,4")
    p1.label(n_thresh, 0.49, "证明取 N=11（宽松门限）", dx=8, dy=0, size=18, fill=C["rust"], anchor="start")
    for n in range(2, 21):
        val = (n * n - n + 2) / (3 * n * n + 2 * n - 4)
        inside = abs(val - a_lim) < eps and n > n_thresh
        col = C["teal"] if n > n_thresh else (C["olive"] if abs(val - a_lim) < eps else C["rust"])
        p1.dot(n, val, r=4.8, fill=col)
    p1.label(2.6, 0.45, "n=1 时 x₁=2（带外）", size=17.5, fill=C["rust"])
    p1.label(20.2, a_lim + eps, "1/3 + ε", dy=-8, anchor="end", size=18, fill=C["teal"])
    p1.label(20.2, a_lim - eps, "1/3 − ε", dy=20, anchor="end", size=18, fill=C["teal"])
    svg.text(x + w / 2, y + 382, "放缩 |xₙ − 1/3| < 5/(9n) < ε，不求最小 N，只要存在即可", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Divergent (-1)^n
    x, y, w, h = svg.card(666, y0, 418, 464, "发散：(−1)ⁿ 在 ±1 间跳动", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 10,
        y + 8,
        w - 20,
        340,
        0,
        11,
        -1.5,
        1.5,
        xlabel="n",
        ylabel="xₙ",
        xticks=[(2, "2"), (4, "4"), (6, "6"), (8, "8"), (10, "10")],
        yticks=[(-1, "−1"), (1, "1")],
        show_origin=False,
    )
    # Candidate strip around 1 with eps=0.5
    sx1, sy1 = p2.pt(0, 1.4)
    sx2, sy2 = p2.pt(11, 0.6)
    svg.rect(sx1, sy1, sx2 - sx1, sy2 - sy1, fill=C["rust_bg"], stroke="none", opacity=0.7, clip=p2.clip)
    p2.hline(1.0, 0, 11, color=C["rust"], width=1.6, dash="5,4")
    for n in range(1, 11):
        v = 1 if n % 2 == 0 else -1
        p2.dot(n, v, r=5.0, fill=C["teal"] if v > 0 else C["rust"])
    p2.label(5.5, 0.42, "任取窄带（ε<1）", size=19, fill=C["rust"], anchor="middle")
    p2.label(5.5, -0.52, "总有无穷多项落在带外", size=19, fill=C["rust"], anchor="middle")
    svg.text(x + w / 2, y + 382, "有界 ≠ 收敛；“存在无穷项落入”≠“某项后全落入”", size=19, fill=C["ink"], weight="700", anchor="middle", max_width=w - 16)

    svg.footer_notes(
        652,
        [
            "左图：蓝色横带是 1/3 的 ε 邻域（图取 ε=0.05）；n > 11 后所有点永不再出带，证明中放大误差只会让 N 更保守，不影响正确性。",
            "右图：即使有无穷多偶数项落在 1 的邻域内，奇数项恒为 −1 始终在带外，所以 (−1)ⁿ 发散。",
        ],
    )
    return svg.render()


def gen_04_squeeze_monotone() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 4 讲 · 两边夹与单调有界",
        "夹逼准则与例 12 递推数列的单调收敛方向",
        "左侧展示上下两列夹向同一极限；右侧展示 yₙ₊₁ = √(a + yₙ) 依初值位置从两侧单调逼近不动点 L",
        "teal",
    )

    # Left: Squeeze theorem using Example 11: n/(n^2+n) <= sum 1/(n^2+k) <= n/(n^2+1) -> 0
    x, y, w, h = svg.card(36, y0, 514, 464, "两边夹：例 11 和式被两端压向 0", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        15.5,
        -0.05,
        0.62,
        xlabel="n",
        ylabel="",
        xticks=[(3, "3"), (6, "6"), (9, "9"), (12, "12"), (15, "15")],
        yticks=[(0.2, "0.2"), (0.4, "0.4"), (0.6, "0.6")],
        show_origin=False,
    )
    ns = list(range(1, 16))
    low = [n / (n * n + n) for n in ns]
    mid = [sum(1 / (n * n + k) for k in range(1, n + 1)) for n in ns]
    high = [n / (n * n + 1) for n in ns]
    # Shade between low and high
    poly_pts = [p1.pt(n, h_v) for n, h_v in zip(ns, high)] + [p1.pt(n, l_v) for n, l_v in zip(reversed(ns), reversed(low))]
    svg.polygon(poly_pts, fill=C["teal_bg"], opacity=0.65, clip=p1.clip)
    svg.polyline([p1.pt(n, h_v) for n, h_v in zip(ns, high)], stroke=C["rust"], stroke_width=2.4, dash="6,4", clip=p1.clip)
    svg.polyline([p1.pt(n, l_v) for n, l_v in zip(ns, low)], stroke=C["olive"], stroke_width=2.4, dash="6,4", clip=p1.clip)
    for n, m_v in zip(ns, mid):
        p1.dot(n, m_v, r=4.2, fill=C["teal"])
    p1.label(3.6, 0.44, "上界 n/(n²+1) → 0", size=19, fill=C["rust"])
    p1.label(4.0, 0.25, "目标和式 yₙ", size=19, fill=C["teal"])
    p1.label(2.2, 0.08, "下界 n/(n²+n) → 0", size=19, fill=C["olive"])
    svg.text(x + w / 2, y + 382, "不必求出和式闭式，只需逐项用最大/最小分母夹住", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Monotone cobweb for y_{n+1} = sqrt(a + y_n) with a=2 -> L=2 (wait: if a=2, y_1=2 is fixed!
    # Show a = 1 (L=(1+sqrt(5))/2 ≈ 1.618, y_1 = 1 < L increasing) vs a = 4 (L=(1+sqrt(17))/2 ≈ 2.562, y_1 = 4 > L decreasing)!)
    x, y, w, h = svg.card(570, y0, 514, 464, "例 12：yₙ₊₁ = √(a + yₙ) 两种单调情形", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        4.6,
        0,
        4.6,
        xlabel="yₙ",
        ylabel="yₙ₊₁",
        xticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4")],
        yticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4")],
    )
    p2.curve(lambda t: t, 0, 4.5, color=C["muted"], stroke_width=1.8, dash="6,4")
    # Case 1: a = 1, y1 = 1 -> L = (1+sqrt(5))/2 ≈ 1.618 (increasing)
    g1 = lambda t: math.sqrt(1.0 + t)
    L1 = (1.0 + math.sqrt(5.0)) / 2.0
    p2.curve(g1, 0, 4.5, color=C["teal"], stroke_width=2.8)
    p2.cobweb(g1, 1.0, 4, color=C["teal"], width=2.2)
    p2.dot(L1, L1, r=5.4, fill=C["teal"])
    # Case 2: a = 4, y1 = 4 -> L = (1+sqrt(17))/2 ≈ 2.5616 (decreasing)
    g2 = lambda t: math.sqrt(4.0 + t)
    L2 = (1.0 + math.sqrt(17.0)) / 2.0
    p2.curve(g2, 0, 4.5, color=C["rust"], stroke_width=2.8)
    p2.cobweb(g2, 4.0, 4, color=C["rust"], width=2.2)
    p2.dot(L2, L2, r=5.4, fill=C["rust"])

    p2.label(3.6, g2(3.6), "a=4（a>2 递减）", dx=-8, dy=-16, size=18, fill=C["rust"], anchor="end")
    p2.label(3.6, g1(3.6), "a=1（a≤2 递增）", dx=-8, dy=24, size=18, fill=C["teal"], anchor="end")
    p2.label(4.2, 4.3, "y = x", size=18, fill=C["muted"], anchor="end")
    p2.label(L2, L2, "L₂≈2.56", dx=-10, dy=-12, size=18, fill=C["rust"], anchor="end")
    p2.label(L1, L1, "L₁≈1.62", dx=10, dy=18, size=18, fill=C["teal"])
    svg.text(x + w / 2, y + 382, "单调方向由首两项决定，极限统一满足 L = √(a + L)", size=20, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：每项分母落在 [n²+1, n²+n] 内，n 项求和立刻被两条趋于 0 的虚线夹成喇叭口收敛到 0。",
            "右图：梯级折线顺着曲线 y=√(a+x) 与直线 y=x 爬向交点；a≤2 时 y₁<L 向上逼近，a>2 时 y₁>L 向下逼近。",
        ],
    )
    return svg.render()


def gen_04_e_and_trig_area() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 4 讲 · 两个重要极限源头",
        "自然常数 e 的双侧夹逼与单位圆面积不等式",
        "左图：aₙ=(1+1/n)ⁿ 递增、bₙ=(1+1/n)ⁿ⁺¹ 递减夹住 e；右图：面积包含推出 sin θ < θ < tan θ",
        "olive",
    )

    # Left: a_n and b_n clamping e
    x, y, w, h = svg.card(36, y0, 514, 464, "(1+1/n)ⁿ ↑ e ↓ (1+1/n)ⁿ⁺¹", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        16,
        1.8,
        4.2,
        xlabel="n",
        ylabel="",
        xticks=[(2, "2"), (5, "5"), (10, "10"), (15, "15")],
        yticks=[(2.0, "2"), (math.e, "e"), (3.0, "3"), (4.0, "4")],
        show_origin=False,
    )
    p1.hline(math.e, 0, 16, color=C["gold"], width=2.4, dash="7,4")
    ns = list(range(1, 16))
    an = [(1 + 1 / n) ** n for n in ns]
    bn = [(1 + 1 / n) ** (n + 1) for n in ns]
    svg.polyline([p1.pt(n, v) for n, v in zip(ns, an)], stroke=C["teal"], stroke_width=2.4, clip=p1.clip)
    svg.polyline([p1.pt(n, v) for n, v in zip(ns, bn)], stroke=C["rust"], stroke_width=2.4, clip=p1.clip)
    for n, va, vb in zip(ns, an, bn):
        p1.dot(n, va, r=4.0, fill=C["teal"])
        p1.dot(n, vb, r=4.0, fill=C["rust"])
    p1.label(6.0, 3.25, "bₙ = (1+1/n)ⁿ⁺¹ ↘ e", size=19, fill=C["rust"])
    p1.label(6.0, 2.25, "aₙ = (1+1/n)ⁿ ↗ e", size=19, fill=C["teal"])
    p1.label(15.3, math.e, "e ≈ 2.718", dy=-10, anchor="end", size=19, fill=C["gold"])
    svg.text(x + w / 2, y + 382, "取对数立得：1/(n+1) < ln(1+1/n) < 1/n", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Unit circle sin(theta) < theta < tan(theta)
    x, y, w, h = svg.card(570, y0, 514, 464, "几何面积夹逼：sin θ < θ < tan θ", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.18,
        1.42,
        -0.16,
        1.25,
        xlabel="x",
        ylabel="y",
        xticks=[(1.0, "1")],
        yticks=[(1.0, "1")],
    )
    th = 0.78  # ~44.7 deg
    ox, oy = p2.pt(0, 0)
    ax_p, ay_p = p2.pt(1, 0)
    bx_p, by_p = p2.pt(math.cos(th), math.sin(th))
    cx_p, cy_p = p2.pt(math.cos(th), 0)
    dx_p, dy_p = p2.pt(1, math.tan(th))

    # 1) Outer triangle OAD (tan theta / 2)
    svg.polygon([(ox, oy), (ax_p, ay_p), (dx_p, dy_p)], fill=C["rust_bg"], stroke=C["rust"], stroke_width=2.0, opacity=0.55, clip=p2.clip)
    # 2) Sector OAB (theta / 2)
    arc_pts = [p2.pt(math.cos(t), math.sin(t)) for t in [th * i / 40 for i in range(41)]]
    svg.polygon([(ox, oy)] + arc_pts, fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.0, opacity=0.72, clip=p2.clip)
    # 3) Inner triangle OAB (sin theta / 2)
    svg.polygon([(ox, oy), (ax_p, ay_p), (bx_p, by_p)], fill=C["teal_bg"], stroke=C["teal"], stroke_width=2.4, opacity=0.88, clip=p2.clip)
    # Full first quadrant unit circle arc
    p2.parametric(math.cos, math.sin, 0, math.pi / 2, color=C["ink"], stroke_width=2.4)
    # Height BC
    svg.line(bx_p, by_p, cx_p, cy_p, stroke=C["teal"], stroke_width=2.0, dash="5,3")
    # Tangent AD
    svg.line(ax_p, ay_p, dx_p, dy_p, stroke=C["rust"], stroke_width=2.8)
    # Ray OD
    svg.line(ox, oy, dx_p, dy_p, stroke=C["ink"], stroke_width=2.0)
    for xv, yv, col in [(1, 0, C["ink"]), (math.cos(th), math.sin(th), C["teal"]), (1, math.tan(th), C["rust"]), (math.cos(th), 0, C["teal"])]:
        p2.dot(xv, yv, r=4.6, fill=col)

    p2.label(1.0, 0.0, "A(1,0)", dx=8, dy=20, size=18, fill=C["ink"])
    p2.label(math.cos(th), math.sin(th), "B", dx=-12, dy=-10, size=20, fill=C["teal"], anchor="end")
    p2.label(math.cos(th), 0, "C", dy=20, size=18, fill=C["teal"], anchor="middle")
    p2.label(1.0, math.tan(th), "D(1, tan θ)", dx=6, dy=-8, size=19, fill=C["rust"])
    p2.label(0.24, 0.08, "θ", size=20, fill=C["ink"], italic=True)
    p2.label(math.cos(th) - 0.03, math.sin(th) * 0.45, "sin θ", dx=-6, size=18, fill=C["teal"], anchor="end")
    p2.label(1.04, math.tan(th) * 0.48, "tan θ", dx=4, size=18, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "S△OAB = ½sin θ < S扇形 = ½θ < S△OAD = ½tan θ", size=20, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：aₙ 与 bₙ 从上下两侧把 e 夹住，由此直接导出欧拉常数 γ = lim(Σ1/k − ln n) 的收敛性。",
            "右图：三块涂色区域严格嵌套（蓝 ⊂ 黄 ⊂ 红），弧度制下扇形面积恰为 ½θ，是证明 sin x/x → 1 的唯一几何入口。",
        ],
        accent=C["olive"],
    )
    return svg.render()


def gen_05_nested_uncountable() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 5 讲 · 实数基本定理",
        "闭区间套定理与实数不可列的三等分构造",
        "闭区间嵌套且长度趋零时交集恰为一点 ξ；反证 R 不可列时用三等分避开每个 xₙ",
        "teal",
    )

    # Left: Nested intervals
    x, y, w, h = svg.card(36, y0, 514, 464, "闭区间套：[aₙ₊₁, bₙ₊₁] ⊂ [aₙ, bₙ] 且 bₙ−aₙ→0", title_color=C["teal"], num="①")
    # Draw stacked intervals converging to xi
    xi_x = x + w * 0.56
    svg.line(xi_x, y + 26, xi_x, y + 286, stroke=C["rust"], stroke_width=2.2, dash="6,4")
    svg.text(xi_x, y + 20, "唯一公共点 ξ", size=20, fill=C["rust"], weight="700", anchor="middle")
    intervals = [
        (x + 36, x + w - 36, "[a₁, b₁]"),
        (x + 92, x + w - 82, "[a₂, b₂]"),
        (x + 150, x + w - 120, "[a₃, b₃]"),
        (x + 198, x + w - 160, "[a₄, b₄]"),
        (xi_x - 24, xi_x + 22, "[aₙ, bₙ]"),
    ]
    for i, (xl, xr, lbl) in enumerate(intervals):
        iy = y + 54 + i * 48
        svg.line(x + 18, iy, x + w - 18, iy, stroke=C["divider"], stroke_width=1.4)
        svg.line(xl, iy, xr, iy, stroke=C["teal"], stroke_width=6.0)
        svg.circle(xl, iy, 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.8)
        svg.circle(xr, iy, 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.8)
        svg.text(xl, iy - 12, lbl.split(",")[0][1:], size=18, fill=C["teal"], weight="700", anchor="middle")
        svg.text(xr, iy - 12, lbl.split(",")[1][:-1].strip(), size=18, fill=C["teal"], weight="700", anchor="middle")
    # Counterexample box
    svg.rect(x + 16, y + 302, w - 32, 82, rx=10, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.4)
    svg.text(x + 30, y + 332, "两条件缺一不可：", size=19, fill=C["rust"], weight="700")
    svg.text(x + 30, y + 364, "• 开区间 (0, 1/n) 交集为空  • [0, 1+1/n] 交集是 [0,1]", size=18, fill=C["ink"], max_width=w - 60)

    # Right: Cantor uncountability trisection
    x, y, w, h = svg.card(570, y0, 514, 464, "实数不可列：为什么必须“三等分”？", title_color=C["plum"], num="②")
    # Step 1: [a1, b1] avoiding x1
    s1l, s1r = x + 36, x + w - 36
    y1 = y + 66
    svg.text(x + 20, y1 - 24, "第 1 步：选 [a₁, b₁] 避开 x₁", size=19, fill=C["ink"], weight="700")
    svg.line(s1l, y1, s1r, y1, stroke=C["plum"], stroke_width=6.0)
    svg.circle(x + 20, y1, 5.5, fill=C["rust"], stroke=C["card"], stroke_width=1.5)
    svg.text(x + 20, y1 + 24, "x₁", size=19, fill=C["rust"], weight="700", anchor="middle")
    # Trisection ticks on [a1, b1]
    t1 = s1l + (s1r - s1l) / 3
    t2 = s1l + 2 * (s1r - s1l) / 3
    for tx in [s1l, t1, t2, s1r]:
        svg.line(tx, y1 - 10, tx, y1 + 10, stroke=C["ink"], stroke_width=2.0)
    # Place x2 right on the first division point t1 (worst case!)
    svg.circle(t1, y1, 6.5, fill=C["rust"], stroke=C["card"], stroke_width=1.8)
    svg.text(t1, y1 + 26, "x₂（最坏落在分点）", size=18, fill=C["rust"], weight="700", anchor="middle")
    svg.text((t2 + s1r) / 2, y1 + 26, "选第 3 段 → [a₂, b₂]", size=18, fill=C["olive"], weight="700", anchor="middle")

    # Step 2: zoom [a2, b2]
    y2 = y + 178
    svg.text(x + 20, y2 - 24, "第 2 步：三等分 [a₂, b₂]，选不含 x₃ 的子段", size=19, fill=C["ink"], weight="700")
    s2l, s2r = x + 110, x + w - 36
    svg.line(s2l, y2, s2r, y2, stroke=C["olive"], stroke_width=6.0)
    u1 = s2l + (s2r - s2l) / 3
    u2 = s2l + 2 * (s2r - s2l) / 3
    for tx in [s2l, u1, u2, s2r]:
        svg.line(tx, y2 - 10, tx, y2 + 10, stroke=C["ink"], stroke_width=2.0)
    svg.circle(u2 - 14, y2, 6.0, fill=C["rust"], stroke=C["card"], stroke_width=1.8)
    svg.text(u2 - 14, y2 + 26, "x₃", size=19, fill=C["rust"], weight="700", anchor="middle")
    svg.text((s2l + u1) / 2, y2 + 26, "选第 1 段 → [a₃, b₃]", size=18, fill=C["teal"], weight="700", anchor="middle")
    # Connectors
    svg.line(t2, y1 + 10, s2l, y2 - 12, stroke=C["muted"], stroke_width=1.5, dash="4,4")
    svg.line(s1r, y1 + 10, s2r, y2 - 12, stroke=C["muted"], stroke_width=1.5, dash="4,4")

    # Summary box
    svg.rect(x + 16, y + 258, w - 32, 126, rx=10, fill=C["plum_bg"], stroke=C["plum_bd"], stroke_width=1.5)
    svg.text(x + 30, y + 290, "三等分的奥妙：", size=20, fill=C["plum"], weight="700")
    svg.text(x + 30, y + 324, "• 二等分时，若 xₙ 落在中点，两个闭半段都含 xₙ；", size=18, fill=C["ink"], max_width=w - 60)
    svg.text(x + 30, y + 356, "• 三等分时，任一点至多属于 2 段，第 3 段必不含 xₙ；", size=18, fill=C["ink"], max_width=w - 60)
    svg.text(x + 30, y + 380, "  最终 ξ ∈ ∩[aₙ,bₙ] 与全部 xₙ 不同，矛盾！", size=18, fill=C["rust"], weight="700", max_width=w - 60)

    svg.footer_notes(
        652,
        [
            "闭区间套定理保证了左端点 aₙ↑ξ、右端点 bₙ↓ξ 夹出唯一实数，证明中仅用单调有界收敛定理。",
            "三等分构造使区间长度按 3⁻⁽ⁿ⁻¹⁾ 收缩，同时把假设列出的全部实数 x₁, x₂, … 逐一排斥在外。",
        ],
    )
    return svg.render()


def gen_05_bw_cauchy() -> str:
    svg = SvgCanvas(1120, 860)
    y0 = svg.header(
        "第 5 讲 · 致密性与柯西收敛原理",
        "有界抽子列、柯西尾和检验与五大基本定理等价链",
        "Bolzano–Weierstrass 靠二分追无穷项；柯西列看尾部是否任意挤紧（例 2 收敛 vs 例 3 调和发散）",
        "teal",
    )

    # Left: BW bisection + subsequence extraction
    x, y, w, h = svg.card(36, y0, 514, 384, "致密性定理：二分含无穷项半段抽子列", title_color=C["teal"], num="①")
    rows = [
        ("[a₁, b₁] = [−M, M]", x + 28, x + w - 28, "xₙ₁", x + 100),
        ("[a₂, b₂]（右半含无穷项）", x + w / 2, x + w - 28, "xₙ₂", x + w - 70),
        ("[a₃, b₃]（左半含无穷项）", x + w / 2, x + w * 0.74, "xₙ₃", x + w * 0.57),
        ("[a₄, b₄] → 缩向 ξ", x + w * 0.62, x + w * 0.74, "xₙ₄", x + w * 0.67),
    ]
    xi_px = x + w * 0.66
    svg.line(xi_px, y + 26, xi_px, y + 266, stroke=C["rust"], stroke_width=2.0, dash="5,4")
    svg.text(xi_px, y + 20, "ξ", size=21, fill=C["rust"], weight="700", anchor="middle", italic=True)
    for i, (lbl, xl, xr, pt_lbl, px) in enumerate(rows):
        ry = y + 60 + i * 58
        svg.text(x + 20, ry - 18, lbl, size=18, fill=C["muted"], weight="700")
        svg.line(x + 24, ry, x + w - 24, ry, stroke=C["divider"], stroke_width=2.0)
        svg.line(xl, ry, xr, ry, stroke=C["teal"], stroke_width=5.6)
        svg.circle(px, ry, 5.5, fill=C["rust"], stroke=C["card"], stroke_width=1.8)
        svg.text(px, ry + 22, pt_lbl, size=18, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 296, "每步在下标 > nₖ₋₁ 的无穷项中取 xₙₖ ⇒ n₁<n₂<… 且 xₙₖ→ξ", size=19, fill=C["ink"], weight="700", anchor="middle", max_width=w - 16)

    # Right: Cauchy Example 2 vs Example 3
    x, y, w, h = svg.card(570, y0, 514, 384, "柯西检验：Σ1/k²（收敛）vs Σ1/k（发散）", title_color=C["rust"], num="②")
    p = Plot2D(
        svg,
        x + 12,
        y + 6,
        w - 24,
        258,
        0,
        21,
        0.8,
        4.0,
        xlabel="n",
        ylabel="Sₙ",
        xticks=[(4, "4"), (8, "8"), (12, "12"), (16, "16"), (20, "20")],
        yticks=[(1.645, "π²/6"), (2.5, "2.5"), (3.5, "3.5")],
        show_origin=False,
    )
    ns = list(range(1, 21))
    s_harm = []
    s_sq = []
    acc1 = acc2 = 0.0
    for n in ns:
        acc1 += 1.0 / n
        acc2 += 1.0 / (n * n)
        s_harm.append(acc1)
        s_sq.append(acc2)
    p.hline(math.pi ** 2 / 6, 0, 21, color=C["teal"], width=1.6, dash="5,4")
    svg.polyline([p.pt(n, v) for n, v in zip(ns, s_harm)], stroke=C["rust"], stroke_width=2.8, clip=p.clip)
    svg.polyline([p.pt(n, v) for n, v in zip(ns, s_sq)], stroke=C["teal"], stroke_width=2.8, clip=p.clip)
    # Mark |x_{2n} - x_n| > 1/2 at n=8 -> 16
    p.dot(8, s_harm[7], r=5.0, fill=C["rust"])
    p.dot(16, s_harm[15], r=5.0, fill=C["rust"])
    svg.line(p.sx(8), p.sy(s_harm[7]), p.sx(16), p.sy(s_harm[7]), stroke=C["rust"], stroke_width=1.6, dash="4,3")
    svg.arrow(p.sx(16), p.sy(s_harm[7]), p.sx(16), p.sy(s_harm[15]), color=C["rust"], stroke_width=2.2, head_len=8, head_w=3.8)
    p.label(16.2, (s_harm[7] + s_harm[15]) / 2, "x₁₆−x₈ > ½", dx=4, dy=6, size=18, fill=C["rust"], anchor="end")
    p.label(4.0, 3.2, "例 3：Σ1/k 非柯西列", size=19, fill=C["rust"])
    p.label(10.5, 1.92, "例 2：Σ1/k²，|xₘ−xₙ| < 1/n", size=18.5, fill=C["teal"], anchor="middle")
    svg.text(x + w / 2, y + 296, "柯西列不依赖已知极限值，是收敛的唯一充要判据", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Middle banner: Equivalence chain
    ey = y0 + 402
    svg.rect(36, ey, 1048, 106, rx=16, fill=C["card"], stroke=C["border"], stroke_width=1.6)
    svg.text(58, ey + 34, "实数系完备性五大基本定理等价链（本讲推导路径）", size=21, fill=C["ink"], weight="700")
    nodes = ["确界原理", "单调有界", "闭区间套", "致密性定理", "柯西收敛原理"]
    cols = [C["teal"], C["olive"], C["gold"], C["plum"], C["rust"]]
    bgs = [C["teal_bg"], C["olive_bg"], C["gold_bg"], C["plum_bg"], C["rust_bg"]]
    nw = 166
    ngap = 40
    nx0 = 64
    for i, (name, fg, bg) in enumerate(zip(nodes, cols, bgs)):
        nx = nx0 + i * (nw + ngap)
        svg.rect(nx, ey + 48, nw, 42, rx=10, fill=bg, stroke=fg, stroke_width=1.8)
        svg.text(nx + nw / 2, ey + 76, name, size=20, fill=fg, weight="700", anchor="middle")
        if i < len(nodes) - 1:
            svg.arrow(nx + nw + 4, ey + 69, nx + nw + ngap - 4, ey + 69, color=C["ink"], stroke_width=2.2, head_len=9, head_w=4.0)

    svg.footer_notes(
        694,
        [
            "充分性证明顺序不可颠倒：柯西列 ⇒ 有界 ⇒ 致密性抽出收敛子列 xₙₖ→ξ ⇒ 再用柯西条件拉动全列收敛于 ξ。",
            "有理数集 Q 中存在柯西列（如 (1+1/n)ⁿ → e ∉ Q）不收敛，实数完备性恰好把轴上所有“空隙”补满。",
        ],
    )
    return svg.render()


def gen_06_epsilon_delta() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 6 讲 · 函数极限",
        "函数极限的 ε–δ 矩形窗口与去心邻域",
        "极限只关心 x₀ 附近去心邻域内的函数走势，与 f(x₀) 取何值（或有无定义）完全无关",
        "teal",
    )

    # Left: General epsilon-delta with removable hole at x0
    x, y, w, h = svg.card(36, y0, 514, 464, "ε–δ 几何含义：去心邻域映入 ε 带", title_color=C["teal"], num="①")
    p1 = Plot2D(svg, x + 12, y + 8, w - 24, 340, 0.0, 4.4, 0.0, 4.2, xlabel="x", ylabel="y", show_grid=False)
    f = lambda t: 0.25 * (t - 0.8) ** 2 + 1.2 + 0.35 * math.sin(1.4 * t)
    x0 = 2.3
    A = f(x0)
    eps = 0.55
    delta = 0.52
    # Horizontal eps band
    bx1, by1 = p1.pt(0, A + eps)
    bx2, by2 = p1.pt(4.4, A - eps)
    svg.rect(bx1, by1, bx2 - bx1, by2 - by1, fill=C["teal_bg"], opacity=0.55, clip=p1.clip)
    # Vertical delta band
    vx1, vy1 = p1.pt(x0 - delta, 4.2)
    vx2, vy2 = p1.pt(x0 + delta, 0)
    svg.rect(vx1, vy1, vx2 - vx1, vy2 - vy1, fill=C["gold_bg"], opacity=0.55, clip=p1.clip)
    # Intersection box
    svg.rect(p1.sx(x0 - delta), p1.sy(A + eps), p1.sx(x0 + delta) - p1.sx(x0 - delta), p1.sy(A - eps) - p1.sy(A + eps), fill="none", stroke=C["rust"], stroke_width=2.2, dash="5,3", clip=p1.clip)

    p1.curve(f, 0.2, 4.1, color=C["teal"], stroke_width=3.2)
    p1.hline(A, 0, x0, color=C["teal"], width=1.6)
    p1.vline(x0, 0, A, color=C["muted"], width=1.6)
    # Hollow dot at (x0, A) and solid displaced dot at (x0, 3.65)
    p1.dot(x0, A, r=6.2, fill=C["teal"], hollow=True)
    p1.dot(x0, 3.55, r=5.6, fill=C["rust"])
    p1.label(x0, 3.55, "f(x₀)（可另取或缺失）", dx=10, dy=6, size=18, fill=C["rust"])
    p1.label(x0, 0.14, "x₀", dy=-6, anchor="middle", size=19, fill=C["ink"])
    p1.label(x0 - delta, 0.14, "x₀−δ", dy=-6, anchor="middle", size=17, fill=C["gold"])
    p1.label(x0 + delta, 0.14, "x₀+δ", dy=-6, anchor="middle", size=17, fill=C["gold"])
    p1.label(0.08, A + eps, "A+ε", dy=-4, size=18, fill=C["teal"])
    p1.label(0.08, A, "A", dy=6, size=19, fill=C["teal"])
    p1.label(0.08, A - eps, "A−ε", dy=16, size=18, fill=C["teal"])
    svg.text(x + w / 2, y + 382, "0 < |x − x₀| < δ ⇒ 曲线段完全留在红框内", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Example 1 lim_{x->0} e^x = 1 asymmetric exact delta
    x, y, w, h = svg.card(570, y0, 514, 464, "例 1：eˣ → 1 的精确不对称区间与 min 取法", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -1.35,
        1.15,
        -0.1,
        2.5,
        xlabel="x",
        ylabel="y",
        xticks=[(-1, "−1"), (1, "1")],
        yticks=[(0.5, "0.5"), (1.0, "1"), (1.5, "1.5"), (2.0, "2")],
    )
    eps2 = 0.5
    xl = math.log(1 - eps2)  # -0.693
    xr = math.log(1 + eps2)  # +0.405
    p2.hline(1 + eps2, -1.3, 1.1, color=C["teal"], width=1.6, dash="5,4")
    p2.hline(1 - eps2, -1.3, 1.1, color=C["teal"], width=1.6, dash="5,4")
    svg.rect(p2.sx(-xr), p2.sy(1 + eps2), p2.sx(xr) - p2.sx(-xr), p2.sy(1 - eps2) - p2.sy(1 + eps2), fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.0, opacity=0.65, clip=p2.clip)
    p2.curve(math.exp, -1.3, 0.92, color=C["rust"], stroke_width=3.2)
    p2.vline(xl, 0, 1 - eps2, color=C["muted"], width=1.6)
    p2.vline(xr, 0, 1 + eps2, color=C["olive"], width=2.0)
    p2.dot(xl, 1 - eps2, r=4.6, fill=C["muted"])
    p2.dot(xr, 1 + eps2, r=5.0, fill=C["olive"])
    p2.dot(0, 1, r=5.0, fill=C["rust"])
    p2.label(xl, 0.28, "ln(1−ε)≈−0.69", dx=-6, dy=0, size=17, fill=C["muted"], anchor="end")
    p2.label(xr, 0.28, "ln(1+ε)≈0.41", dx=6, dy=0, size=17, fill=C["olive"])
    p2.label(0.68, math.exp(0.68), "y = eˣ", dx=6, dy=-4, size=20, fill=C["rust"])
    p2.label(0.0, 1.85, "对称邻域取较短一侧 δ = ln(1+ε)", size=18, fill=C["olive"], anchor="middle")
    svg.text(x + w / 2, y + 382, "δ = min{ ln(1+ε), −ln(1−ε) } = ln(1+ε)", size=20, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：x₀ 处画空心圈并故意把 f(x₀) 抬高到带外，凸显 0 < |x−x₀| 排除了中心点，极限值 A 仍存在。",
            "右图：因为 eˣ 下凸递增、右半侧更陡，y = 1±ε 反解出的左宽大于右宽，取对称 δ 邻域必须取两者最小值。",
        ],
    )
    return svg.render()


def gen_06_sinx_heine() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 6 讲 · 夹逼与归结原则",
        "重要极限 sin x / x → 1 与 Heine 定理反证振荡无极限",
        "左图：cos x < sin x / x < 1 双侧夹逼；右图：两列趋于 0 的点列映到不同高度 0 与 1",
        "teal",
    )

    # Left: cos x < sin x / x < 1
    x, y, w, h = svg.card(36, y0, 514, 464, "例 3：cos x < sin x / x < 1（偶函数对称）", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -2.2,
        2.2,
        -0.1,
        1.25,
        xlabel="x",
        ylabel="y",
        xticks=[(-math.pi / 2, "−π/2"), (math.pi / 2, "π/2")],
        yticks=[(0.5, "0.5"), (1.0, "1")],
    )
    p1.shade_between(lambda t: 1.0, math.cos, -math.pi / 2, math.pi / 2, fill=C["teal_bg"], opacity=0.55)
    p1.hline(1.0, -2.1, 2.1, color=C["rust"], width=2.4, dash="6,4")
    p1.curve(math.cos, -2.1, 2.1, color=C["olive"], stroke_width=2.6, dash="6,4")
    p1.curve(lambda t: 1.0 if abs(t) < 1e-6 else math.sin(t) / t, -2.1, 2.1, color=C["teal"], stroke_width=3.4)
    p1.dot(0, 1.0, r=5.8, fill=C["teal"], hollow=True)
    p1.label(1.4, 1.04, "上界 y = 1", size=19, fill=C["rust"], anchor="middle")
    p1.label(1.35, math.sin(1.35) / 1.35, "sin x / x", dx=6, dy=-12, size=20, fill=C["teal"])
    p1.label(1.25, math.cos(1.25), "下界 cos x", dx=6, dy=18, size=19, fill=C["olive"])
    svg.text(x + w / 2, y + 382, "x=0 无定义（空心），但被 1 与 cos x 紧夹于 1", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Heine theorem on sin(1/x)
    x, y, w, h = svg.card(570, y0, 514, 464, "例 5：Heine 定理证 sin(1/x) 在 0 处无极限", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.05,
        0.72,
        -1.35,
        1.35,
        xlabel="x",
        ylabel="y",
        xticks=[(1 / math.pi, "1/π"), (2 / math.pi, "2/π")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    # High density plot of sin(1/x) from 0.045 to 0.70
    pts = []
    for i in range(600):
        # sample uniformly in u = 1/x from 1/0.7 to 22
        u = 1.0 / 0.70 + (24.0 - 1.0 / 0.70) * i / 599
        xv = 1.0 / u
        pts.append(p2.pt(xv, math.sin(u)))
    svg.polyline(pts, stroke=C["slate"], stroke_width=2.0, opacity=0.85, clip=p2.clip)
    p2.hline(1.0, 0, 0.7, color=C["rust"], width=1.4, dash="4,4")
    # Sequence 1: x_n^(1) = 1/(n*pi) -> sin = 0
    for n in [1, 2, 3, 4, 5]:
        p2.dot(1.0 / (n * math.pi), 0.0, r=5.2, fill=C["teal"])
    # Sequence 2: x_n^(2) = 1/(2n*pi + pi/2) -> sin = 1 (and n=0 -> 2/pi)
    for n in [0, 1, 2, 3]:
        p2.dot(1.0 / (2 * n * math.pi + math.pi / 2), 1.0, r=5.2, fill=C["rust"])
    p2.label(0.42, 1.12, "xₙ⁽²⁾ = 1/(2nπ+π/2) → 高度恒为 1", size=18, fill=C["rust"], anchor="middle")
    p2.label(0.45, -0.35, "xₙ⁽¹⁾ = 1/(nπ) → 高度恒为 0", size=18, fill=C["teal"], anchor="middle")
    svg.text(x + w / 2, y + 382, "两列同趋于 0⁺ 的点列给出不同极限 0 ≠ 1 ⇒ 极限不存在", size=19, fill=C["ink"], weight="700", anchor="middle", max_width=w - 16)

    svg.footer_notes(
        652,
        [
            "左图：cos x 与 sin x/x 都是偶函数，故只需在 (0, π/2) 推出不等式，左侧 (−π/2, 0) 自动对称成立。",
            "右图：用 Heine 定理证极限不存在，只需挑出两列趋于 x₀ 的数列使 f(xₙ) 趋于不同值，不必硬碰 ε–δ 否定式。",
        ],
    )
    return svg.render()


def gen_06_onesided_24types() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 6 讲 · 单侧极限与极限过程推广",
        "单侧极限对接（例 5 / 例 7）与 6×4 = 24 种极限结构速查",
        "分段点必须分左右考察；24 种定义全由“自变量门限（δ 或 X）× 函数值控制（ε 或 G）”组合而成",
        "teal",
    )

    # Left: Example 5 & Example 7 side-by-side small plots stacked or combined
    x, y, w, h = svg.card(36, y0, 514, 464, "例 5（左右相等）与例 7（单侧趋于 −∞）", title_color=C["teal"], num="①")
    # Top mini plot: Ex 5
    p1 = Plot2D(svg, x + 10, y + 4, w - 20, 174, -2.2, 2.2, -0.6, 2.6, xlabel="x", ylabel="y", xticks=[(-1, "−1"), (1, "1")], yticks=[(2, "2")])
    p1.curve(lambda t: math.sin(2 * t) / t, -2.1, -0.02, color=C["teal"], stroke_width=3.0)
    p1.curve(lambda t: 2 * math.cos(t * t), 0.0, 2.1, color=C["olive"], stroke_width=3.0)
    p1.dot(0, 2, r=5.2, fill=C["olive"])
    p1.label(-1.35, 1.75, "sin(2x)/x (x<0)", size=18, fill=C["teal"], anchor="middle")
    p1.label(1.25, 2.15, "2cos(x²) (x≥0)", size=18, fill=C["olive"], anchor="middle")
    p1.label(0.15, 0.72, "左右极限均为 2 ⇒ 极限 = 2", size=18, fill=C["ink"])

    # Bottom mini plot: Ex 7 x^2/(x-1) as x -> 1-
    p2 = Plot2D(svg, x + 10, y + 196, w - 20, 174, -0.3, 1.5, -14, 4, xlabel="x", ylabel="y", xticks=[(0.5, "0.5"), (1.0, "1")], yticks=[(-10, "−10"), (-5, "−5")])
    p2.vline(1.0, -14, 4, color=C["rust"], width=2.0, dash="6,4")
    p2.curve(lambda t: t * t / (t - 1.0), -0.2, 0.935, color=C["rust"], stroke_width=3.0)
    p2.hline(-8.0, -0.2, 1.4, color=C["gold"], width=1.6, dash="4,4")
    p2.label(0.28, -9.8, "y = −G", size=18, fill=C["gold"])
    p2.label(0.72, -5.2, "x²/(x−1) → −∞", size=19, fill=C["rust"], anchor="end")
    p2.label(1.06, -12.0, "x=1", size=18, fill=C["rust"])

    # Right: 6 x 4 definition builder matrix
    x, y, w, h = svg.card(570, y0, 514, 464, "24 种极限定义组合器（无需死背）", title_color=C["plum"], num="②")
    svg.text(x + 16, y + 26, "第一步：看自变量过程 → 选门限（6 种）", size=20, fill=C["teal"], weight="700")
    proc_items = [
        ("x → x₀", "∃δ>0, 0<|x−x₀|<δ"),
        ("x → x₀⁺", "∃δ>0, 0<x−x₀<δ"),
        ("x → x₀⁻", "∃δ>0, −δ<x−x₀<0"),
        ("x → ∞", "∃X>0, |x|>X"),
        ("x → +∞", "∃X>0, x>X"),
        ("x → −∞", "∃X>0, x<−X"),
    ]
    for i, (k, v) in enumerate(proc_items):
        col_i = i % 2
        row_i = i // 2
        bx = x + 12 + col_i * 232
        by = y + 40 + row_i * 54
        svg.rect(bx, by, 222, 44, rx=8, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.4)
        svg.text(bx + 10, by + 28, f"{k}：{v}", size=16.5, fill=C["ink"], weight="700", max_width=204)

    svg.text(x + 16, y + 230, "第二步：看函数值去向 → 选控制式（4 种）", size=20, fill=C["rust"], weight="700")
    val_items = [
        ("→ A（有限）", "∀ε>0, |f(x)−A| < ε"),
        ("→ ∞（未定号）", "∀G>0, |f(x)| > G"),
        ("→ +∞", "∀G>0, f(x) > G"),
        ("→ −∞", "∀G>0, f(x) < −G"),
    ]
    for i, (k, v) in enumerate(val_items):
        col_i = i % 2
        row_i = i // 2
        bx = x + 12 + col_i * 232
        by = y + 244 + row_i * 58
        svg.rect(bx, by, 222, 48, rx=8, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.4)
        svg.text(bx + 12, by + 22, k, size=17, fill=C["rust"], weight="700")
        svg.text(bx + 12, by + 42, v, size=16.5, fill=C["ink"], max_width=200)

    svg.text(x + w / 2, y + 382, "注意：未定号 ∞ 不能用保序性与夹逼性！", size=20, fill=C["rust"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左上图：分段函数在分界点 x=0 分别算左支与右支，两侧都趋于 2 才保证双侧极限存在。",
            "左下图：例 7 中 x→1⁻ 时分母 x−1 < 0，放缩 x² > 1/4 使分式更负（方向朝下），正好压进 y < −G。",
        ],
    )
    return svg.render()


def gen_07_removable_classification() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 7 讲 · 函数的间断点",
        "可去间断点补点接通与间断点三步判定流程",
        "已有图展示跳跃与第二类间断点；本图补齐第一类中的可去间断点及完整分类决策树",
        "teal",
    )

    # Left: x*sin(1/x) removable discontinuity
    x, y, w, h = svg.card(36, y0, 514, 464, "可去间断点：y = x·sin(1/x) 在 x = 0", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.55,
        0.55,
        -0.55,
        0.55,
        xlabel="x",
        ylabel="y",
        xticks=[(-0.4, "−0.4"), (-0.2, "−0.2"), (0.2, "0.2"), (0.4, "0.4")],
        yticks=[(-0.4, "−0.4"), (0.4, "0.4")],
    )
    p1.curve(lambda t: abs(t), -0.52, 0.52, color=C["gold"], stroke_width=1.8, dash="6,4")
    p1.curve(lambda t: -abs(t), -0.52, 0.52, color=C["gold"], stroke_width=1.8, dash="6,4")
    # Plot x*sin(1/x) densely on both sides
    for side in (-1, 1):
        pts = []
        for i in range(450):
            u = 1.0 / 0.52 + (55.0 - 1.0 / 0.52) * i / 449
            xv = side / u
            pts.append(p1.pt(xv, xv * math.sin(u)))
        svg.polyline(pts, stroke=C["teal"], stroke_width=2.2, clip=p1.clip)
    p1.dot(0, 0, r=6.5, fill=C["rust"], hollow=True)
    p1.label(0.32, 0.36, "上包络 y = |x|", size=18, fill=C["gold"])
    p1.label(0.32, -0.38, "下包络 y = −|x|", size=18, fill=C["gold"])
    p1.label(0.04, 0.08, "x=0 空心洞（补定义 f(0)=0 即连续）", dx=12, dy=-48, size=18, fill=C["rust"])
    svg.arrow(p1.sx(0.14), p1.sy(0.16), p1.sx(0.025), p1.sy(0.025), color=C["rust"], stroke_width=2.0, head_len=9, head_w=4.0)
    svg.text(x + w / 2, y + 382, "|x·sin(1/x)| ≤ |x| → 0 ⇒ 左右极限均为 0（可去）", size=20, fill=C["ink"], weight="700", anchor="middle")

    # Right: Decision flowchart
    x, y, w, h = svg.card(570, y0, 514, 464, "间断点三步判定决策树", title_color=C["plum"], num="②")
    # Step 1 box
    svg.rect(x + 70, y + 14, w - 140, 56, rx=12, fill=C["slate_bg"], stroke=C["slate"], stroke_width=1.8)
    svg.text(x + w / 2, y + 40, "① 算左右极限 f(x₀⁻) 与 f(x₀⁺)", size=19, fill=C["slate"], weight="700", anchor="middle")
    svg.text(x + w / 2, y + 62, "（先确认两侧去心邻域均有定义）", size=16.5, fill=C["muted"], anchor="middle")

    # Branch left: not both finite -> 2nd kind
    svg.arrow(x + 140, y + 70, x + 98, y + 132, color=C["rust"], stroke_width=2.2)
    svg.text(x + 68, y + 106, "至少一侧", size=16.5, fill=C["rust"], weight="700")
    svg.text(x + 60, y + 124, "不存在/∞", size=16.5, fill=C["rust"], weight="700")
    svg.rect(x + 14, y + 138, 174, 88, rx=12, fill=C["rust_bg"], stroke=C["rust"], stroke_width=1.8)
    svg.text(x + 101, y + 170, "第二类间断点", size=20, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + 101, y + 198, "无穷（e^(1/x)）", size=17, fill=C["ink"], anchor="middle")
    svg.text(x + 101, y + 219, "振荡（sin(1/x)）", size=17, fill=C["ink"], anchor="middle")

    # Branch right: both finite -> Step 2
    svg.arrow(x + w - 140, y + 70, x + w - 122, y + 132, color=C["teal"], stroke_width=2.2)
    svg.text(x + w - 102, y + 110, "均存在且有限", size=16.5, fill=C["teal"], weight="700")
    svg.rect(x + 212, y + 138, 252, 54, rx=12, fill=C["teal_bg"], stroke=C["teal"], stroke_width=1.8)
    svg.text(x + 338, y + 172, "② 比较 f(x₀⁻) 与 f(x₀⁺)", size=19, fill=C["teal"], weight="700", anchor="middle")

    # Sub-branch 2a: unequal -> Jump
    svg.arrow(x + 270, y + 192, x + 236, y + 252, color=C["gold"], stroke_width=2.2)
    svg.text(x + 224, y + 228, "不等", size=17, fill=C["gold"], weight="700")
    svg.rect(x + 150, y + 258, 152, 82, rx=12, fill=C["gold_bg"], stroke=C["gold"], stroke_width=1.8)
    svg.text(x + 226, y + 292, "跳跃间断点", size=19, fill=C["gold"], weight="700", anchor="middle")
    svg.text(x + 226, y + 320, "第一类，如 sgn x", size=16.5, fill=C["ink"], anchor="middle")

    # Sub-branch 2b: equal -> Step 3
    svg.arrow(x + 390, y + 192, x + 402, y + 252, color=C["olive"], stroke_width=2.2)
    svg.text(x + 408, y + 228, "相等 = A", size=17, fill=C["olive"], weight="700")
    svg.rect(x + 318, y + 258, 152, 118, rx=12, fill=C["olive_bg"], stroke=C["olive"], stroke_width=1.8)
    svg.text(x + 394, y + 286, "③ 核对 f(x₀)", size=19, fill=C["olive"], weight="700", anchor="middle")
    svg.text(x + 394, y + 316, "缺失或 ≠ A：", size=16.5, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + 394, y + 336, "可去间断点", size=17, fill=C["rust"], weight="700", anchor="middle")
    svg.text(x + 394, y + 362, "= A ⇒ 连续点！", size=17, fill=C["olive"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：乘上因子 x 把 sin(1/x) 原本的剧烈振荡压进两条直线 y = ±|x| 之间，左右极限均收敛到 0，只需补一点即连续。",
            "右图：常见失分点是算完左右极限相等就立刻判“可去”，忘了第 ③ 步核对 f(x₀) 是否恰好等于公共极限 A。",
        ],
    )
    return svg.render()


def gen_08_ivt_fixed_point() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 8 讲 · 闭区间上连续函数的性质",
        "零点存在定理的二分法、介值定理与不动点几何证明",
        "连续曲线跨过水平线必有交点；把区间 [a, b] 映回自身的连续函数图像必穿过对角线 y = x",
        "teal",
    )

    # Left: Zero point + IVT
    x, y, w, h = svg.card(36, y0, 514, 464, "零点存在与介值定理：R_f = [m, M]", title_color=C["teal"], num="①")
    p1 = Plot2D(svg, x + 12, y + 8, w - 24, 340, 0.2, 4.4, -1.6, 2.8, xlabel="x", ylabel="y", show_grid=False)
    f = lambda t: 0.45 * (t - 2.1) ** 3 - 0.55 * (t - 2.1) + 0.35
    a_v, b_v = 0.7, 3.8
    # Min/max on [0.7, 3.8]: f'(t)=1.35(t-2.1)^2 - 0.55 = 0 -> t = 2.1 ± sqrt(0.55/1.35) = 2.1 ± 0.6383
    # Actually at a=0.7: f(0.7) = 0.45*(-1.4)^3 - 0.55*(-1.4) + 0.35 = -1.2348 + 0.77 + 0.35 = -0.1148
    # Let's use a cleaner curve that has clear m, M, and single obvious zero for bisection illustration!
    f = lambda t: 0.9 * math.sin(1.25 * (t - 1.5)) + 0.45 * (t - 2.0) + 0.3
    # Check values: f(0.7) = 0.9*sin(-1.0) - 0.585 + 0.3 = -0.757 - 0.285 = -1.042 < 0
    # f(3.8) = 0.9*sin(2.875) + 0.81 + 0.3 = 0.237 + 1.11 = 1.347 > 0
    # Wait let's also make sure max M is inside (a,b) to show [m, M] clearly!
    # At t=2.76: 1.25*(1.26)=1.575 (sin≈1), f(2.76)≈0.9 + 0.342 + 0.3 = 1.542!
    # At t=3.8: f(3.8) ≈ 1.35 < 1.542. Great!
    # Find exact zero by bisection
    lo, hi = a_v, b_v
    for _ in range(40):
        mid = (lo + hi) / 2
        if f(mid) < 0:
            lo = mid
        else:
            hi = mid
    xi = (lo + hi) / 2
    # Find m, M
    ts = [a_v + (b_v - a_v) * i / 300 for i in range(301)]
    m_v = min(f(t) for t in ts)
    M_v = max(f(t) for t in ts)
    # Horizontal band [m, M]
    svg.rect(p1.sx(a_v), p1.sy(M_v), p1.sx(b_v) - p1.sx(a_v), p1.sy(m_v) - p1.sy(M_v), fill=C["teal_bg"], opacity=0.35, clip=p1.clip)
    p1.curve(f, a_v, b_v, color=C["teal"], stroke_width=3.2)
    p1.hline(M_v, 0.2, b_v, color=C["olive"], width=1.5, dash="5,4")
    p1.hline(m_v, 0.2, b_v, color=C["olive"], width=1.5, dash="5,4")
    c_val = 0.85
    p1.hline(c_val, 0.2, b_v, color=C["gold"], width=2.0, dash="6,4")
    p1.vline(a_v, 0, f(a_v), color=C["muted"], width=1.5)
    p1.vline(b_v, 0, f(b_v), color=C["muted"], width=1.5)
    p1.dot(a_v, f(a_v), r=5.0, fill=C["rust"])
    p1.dot(b_v, f(b_v), r=5.0, fill=C["olive"])
    p1.dot(xi, 0, r=5.8, fill=C["rust"])
    p1.label(a_v, f(a_v), "f(a)<0", dx=6, dy=18, size=18, fill=C["rust"])
    p1.label(b_v, f(b_v), "f(b)>0", dx=-6, dy=-12, size=18, fill=C["olive"], anchor="end")
    p1.label(xi, 0, "ξ（零点）", dx=8, dy=22, size=19, fill=C["rust"])
    p1.label(0.3, M_v, "M", dy=-6, size=18, fill=C["olive"])
    p1.label(0.3, m_v, "m", dy=16, size=18, fill=C["olive"])
    p1.label(0.3, c_val, "任取 C∈(m,M)", dy=-8, size=18, fill=C["gold"])
    svg.text(x + w / 2, y + 382, "f(a)f(b) < 0 ⇒ 必有 ξ∈(a,b) 使 f(ξ)=0；值域填满 [m,M]", size=19, fill=C["ink"], weight="700", anchor="middle", max_width=w - 16)

    # Right: Example 2 Fixed Point f:[a,b]->[a,b]
    x, y, w, h = svg.card(570, y0, 514, 464, "例 2：不动点定理 f([a,b]) ⊂ [a,b]", title_color=C["rust"], num="②")
    p2 = Plot2D(svg, x + 12, y + 8, w - 24, 340, 0.3, 4.2, 0.3, 4.2, xlabel="x", ylabel="y", show_grid=False, show_origin=False)
    a2, b2 = 1.0, 3.6
    # Square [a,b] x [a,b]
    svg.rect(p2.sx(a2), p2.sy(b2), p2.sx(b2) - p2.sx(a2), p2.sy(a2) - p2.sy(b2), fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.0, opacity=0.45, clip=p2.clip)
    p2.curve(lambda t: t, a2, b2, color=C["muted"], stroke_width=2.2, dash="6,4")
    g = lambda t: 2.3 + 0.85 * math.cos(1.1 * (t - 1.0)) + 0.15 * (t - 2.3)
    # Check g(1.0) = 2.3 + 0.85 - 0.195 = 2.955 in [1, 3.6], g(1.0) > 1.0
    # Check g(3.6) = 2.3 + 0.85*cos(2.86) + 0.195 = 2.3 - 0.816 + 0.195 = 1.679 in [1, 3.6], g(3.6) < 3.6
    lo, hi = a2, b2
    for _ in range(40):
        m = (lo + hi) / 2
        if g(m) - m > 0:
            lo = m
        else:
            hi = m
    xf = (lo + hi) / 2
    p2.curve(g, a2, b2, color=C["rust"], stroke_width=3.2)
    p2.dot(a2, g(a2), r=5.0, fill=C["teal"])
    p2.dot(b2, g(b2), r=5.0, fill=C["teal"])
    p2.dot(xf, xf, r=6.2, fill=C["rust"])
    p2.vline(xf, 0.3, xf, color=C["rust"], width=1.6)
    p2.label(a2, a2, "a", dy=24, anchor="middle", size=19, fill=C["ink"])
    p2.label(b2, a2, "b", dy=24, anchor="middle", size=19, fill=C["ink"])
    p2.label(xf, 0.45, "ξ", dy=12, anchor="middle", size=20, fill=C["rust"])
    p2.label(a2, g(a2), "g(a)=f(a)−a ≥ 0", dx=10, dy=-8, size=18, fill=C["teal"])
    p2.label(b2, g(b2), "g(b)=f(b)−b ≤ 0", dx=-10, dy=22, size=18, fill=C["teal"], anchor="end")
    p2.label(xf, xf, "f(ξ) = ξ", dx=10, dy=-12, size=20, fill=C["rust"])
    p2.label(3.5, 3.55, "y = x", dx=-8, dy=-12, size=19, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "辅助函数 g(x) = f(x) − x 在两端异号 ⇒ 必穿过 y = x", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：零点定理只保证“至少有一个零点”，需要唯一性时通常再补“严格单调”。",
            "右图：正方形 [a,b]×[a,b] 把曲线框住，左端在 y=x 上方、右端在 y=x 下方，连续曲线不可能绕过对角线。",
        ],
    )
    return svg.render()


def gen_08_uniform_continuity() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 8 讲 · 一致连续性",
        "一致连续与逐点连续的几何本质：固定 ε 窗口能否全局通吃",
        "一致连续意味着同一宽度 δ 对全区间有效；曲线越陡（斜率无界）时所需 δ 被迫趋于 0",
        "rust",
    )

    # Left: Non-uniformly continuous 1/x on (0,1]
    x, y, w, h = svg.card(36, y0, 514, 464, "反例：1/x 在 (0, 1] 上不一致连续", title_color=C["rust"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.08,
        1.15,
        -0.3,
        6.8,
        xlabel="x",
        ylabel="y",
        xticks=[(0.2, "0.2"), (0.5, "0.5"), (1.0, "1")],
        yticks=[(1, "1"), (2, "2"), (4, "4"), (6, "6")],
    )
    p1.curve(lambda t: 1.0 / t, 0.15, 1.05, color=C["rust"], stroke_width=3.2)
    # Fixed height eps = 1.0 box at x=0.7 vs x=0.25
    # At x=0.65, y=1.54, width for dy=1 is large
    svg.rect(p1.sx(0.5), p1.sy(2.0), p1.sx(1.0) - p1.sx(0.5), p1.sy(1.0) - p1.sy(2.0), fill=C["teal_bg"], stroke=C["teal"], stroke_width=1.8, opacity=0.7, clip=p1.clip)
    # At x_n = 1/3, y_n = 1/6 -> |x_n - y_n| = 1/6, |f(x_n)-f(y_n)| = 3 >= 1
    svg.rect(p1.sx(1 / 6), p1.sy(6.0), p1.sx(1 / 3) - p1.sx(1 / 6), p1.sy(3.0) - p1.sy(6.0), fill=C["rust_bg"], stroke=C["rust"], stroke_width=2.0, opacity=0.72, clip=p1.clip)
    p1.dot(1 / 3, 3.0, r=4.8, fill=C["rust"])
    p1.dot(1 / 6, 6.0, r=4.8, fill=C["rust"])
    p1.label(0.75, 2.25, "右侧平缓：δ₁ = 0.5", size=18, fill=C["teal"], anchor="middle")
    p1.label(0.36, 5.2, "靠 0 极陡：xₙ=1/n, yₙ=1/(2n)", size=18, fill=C["rust"])
    p1.label(0.36, 4.45, "距 1/(2n)→0，但高差 = n ≥ 1", size=18, fill=C["rust"])
    svg.text(x + w / 2, y + 382, "靠近 0 时没有统一 δ；截成 [c, 1] 后立刻一致连续", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Uniformly continuous sin x on R (sliding window)
    x, y, w, h = svg.card(570, y0, 514, 464, "正例：sin x 在 R 上一致连续（滑动窗口）", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.4,
        7.0,
        -1.5,
        1.5,
        xlabel="x",
        ylabel="y",
        xticks=[(math.pi / 2, "π/2"), (math.pi, "π"), (2 * math.pi, "2π")],
        yticks=[(-1, "−1"), (1, "1")],
    )
    p2.curve(math.sin, -0.3, 6.9, color=C["olive"], stroke_width=3.2)
    # Three identical 2*delta x 2*eps windows centered on curve
    eps_w = 0.42
    del_w = 0.42
    for xc in [0.4, math.pi, 5.6]:
        yc = math.sin(xc)
        svg.rect(
            p2.sx(xc - del_w),
            p2.sy(yc + eps_w),
            p2.sx(xc + del_w) - p2.sx(xc - del_w),
            p2.sy(yc - eps_w) - p2.sy(yc + eps_w),
            fill=C["olive_bg"],
            stroke=C["olive"],
            stroke_width=2.0,
            opacity=0.68,
            clip=p2.clip,
        )
        p2.dot(xc, yc, r=4.4, fill=C["olive"])
    p2.label(3.65, 1.18, "同一 2δ×2ε 窗口沿曲线滑行，永不穿出上下边", size=17, fill=C["olive"], anchor="middle")
    p2.label(3.3, -1.2, "|sin x − sin y| ≤ |x − y| ⇒ 取 δ = ε 全局有效", size=18.5, fill=C["ink"], anchor="middle")
    svg.text(x + w / 2, y + 382, "有限开区间 (a,b) 上一致连续 ⇔ 左右端点极限 f(a⁺), f(b⁻) 均有限", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    svg.footer_notes(
        652,
        [
            "左图：无论把水平宽 δ 缩得多小，靠近 0 处曲线几乎竖直，总能找到距离 < δ 但纵差 ≥ 1 的点对（如 1/n 与 1/(2n)）。",
            "右图：区间无界不等于不一致连续——sin x 斜率处处有界（≤1），所以固定 δ = ε 对整条实轴通吃。",
        ],
        accent=C["rust"],
    )
    return svg.render()


def gen_09_infinitesimal_orders() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 9 讲 · 无穷小量与无穷大量的阶",
        "无穷小的衰减阶梯（x → 0⁺）与无穷大的增长阶梯（x → +∞）",
        "比值趋于 0 表示高阶（衰减更快或增长更慢）；常见速度排序是计算极限的直觉标尺",
        "teal",
    )

    # Left: x -> 0+ infinitesimals
    x, y, w, h = svg.card(36, y0, 514, 464, "x → 0⁺：各阶无穷小衰减速度对比", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.05,
        1.12,
        -0.05,
        1.15,
        xlabel="x",
        ylabel="y",
        xticks=[(0.5, "0.5"), (1.0, "1")],
        yticks=[(0.5, "0.5"), (1.0, "1")],
    )
    p1.curve(lambda t: math.sqrt(t), 0, 1.05, color=C["plum"], stroke_width=2.6)
    p1.curve(lambda t: t, 0, 1.05, color=C["teal"], stroke_width=3.0)
    p1.curve(math.sin, 0, 1.05, color=C["olive"], stroke_width=2.6, dash="6,4")
    p1.curve(lambda t: 1 - math.cos(t), 0, 1.05, color=C["gold"], stroke_width=2.8)
    p1.curve(lambda t: t ** 3, 0, 1.03, color=C["rust"], stroke_width=2.8)
    p1.label(0.45, math.sqrt(0.45), "√x（1/2 阶，最慢）", dx=-8, dy=-12, size=18, fill=C["plum"])
    p1.label(0.86, 0.90, "x ~ sin x（1 阶）", dx=-6, dy=-10, size=18, fill=C["teal"], anchor="end")
    p1.label(0.88, 1 - math.cos(0.88), "1−cos x ~ x²/2（2 阶）", dx=-8, dy=-10, size=18, fill=C["gold"], anchor="end")
    p1.label(0.75, 0.75 ** 3, "x³（3 阶，贴轴最快）", dx=-12, dy=22, size=18, fill=C["rust"], anchor="end")
    svg.text(x + w / 2, y + 382, "x → 0⁺ 时越贴近 x 轴越是高阶：x³ = o(1−cos x) = o(x) = o(√x)", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 12)

    # Right: x -> +inf infinities
    x, y, w, h = svg.card(570, y0, 514, 464, "x → +∞：常用无穷大量增长阶梯", title_color=C["rust"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        5.5,
        -0.5,
        26,
        xlabel="x",
        ylabel="y",
        xticks=[(1, "1"), (2, "2"), (3, "3"), (4, "4"), (5, "5")],
        yticks=[(5, "5"), (10, "10"), (15, "15"), (20, "20"), (25, "25")],
        show_origin=False,
    )
    p2.curve(math.exp, 0, 3.28, color=C["rust"], stroke_width=3.2)
    p2.curve(lambda t: t * t, 0, 5.1, color=C["teal"], stroke_width=3.0)
    p2.curve(lambda t: t, 0, 5.4, color=C["olive"], stroke_width=2.6)
    p2.curve(lambda t: math.log(t), 0.35, 5.4, color=C["plum"], stroke_width=2.6)
    p2.label(3.05, math.exp(3.05), "eˣ（指数）", dx=-8, dy=-6, size=19, fill=C["rust"], anchor="end")
    p2.label(4.6, 4.6 * 4.6, "x²（二次幂）", dx=-8, dy=6, size=19, fill=C["teal"], anchor="end")
    p2.label(5.1, 5.4, "x（一次幂）", dx=-6, dy=-12, size=19, fill=C["olive"], anchor="end")
    p2.label(5.1, math.log(5.1), "ln x（对数）", dx=-6, dy=-10, size=19, fill=C["plum"], anchor="end")
    svg.text(x + w / 2, y + 382, "增长排序：eˣ ≫ xᵝ ≫ xᵅ ≫ ln x（β > α > 0）", size=20, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：在原点附近 sin x 与 y = x 几乎完全贴合（比值趋于 1，即等价），而 1−cos x 与 x³ 更快贴向横轴。",
            "右图：指数函数最终碾压任意幂函数，任意正幂函数最终碾压对数函数，这直接决定 ∞/∞ 与 0·∞ 型的极限结果。",
        ],
    )
    return svg.render()


def gen_09_equiv_pitfall() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 9 讲 · 等价替换的边界",
        "加减法为什么不能直接等价替换？（以 tan x − sin x 为例）",
        "tan x 与 sin x 的一阶主项同为 x，相减后主项抵消，真正起作用的是三阶差值 ½x³",
        "rust",
    )

    # Left: Zoomed curves tan x, x, sin x around 0
    x, y, w, h = svg.card(36, y0, 514, 464, "局部放大：一阶主项抵消，三阶差值浮现", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.08,
        1.15,
        -0.1,
        2.15,
        xlabel="x",
        ylabel="y",
        xticks=[(0.5, "0.5"), (1.0, "1.0")],
        yticks=[(0.5, "0.5"), (1.0, "1.0"), (1.5, "1.5"), (2.0, "2.0")],
    )
    # Shade vertical gap between tan x and sin x
    p1.shade_between(math.tan, math.sin, 0.0, 1.05, fill=C["rust_bg"], opacity=0.75)
    p1.curve(math.tan, 0.0, 1.12, color=C["rust"], stroke_width=3.2)
    p1.curve(lambda t: t, 0.0, 1.12, color=C["muted"], stroke_width=2.2, dash="6,4")
    p1.curve(math.sin, 0.0, 1.12, color=C["teal"], stroke_width=3.2)
    # Vertical gap arrow at x = 0.88
    xg = 0.88
    svg.arrow(p1.sx(xg), p1.sy(math.sin(xg)), p1.sx(xg), p1.sy(math.tan(xg)), color=C["rust"], stroke_width=2.6, head_len=9, head_w=4.2)
    svg.arrow(p1.sx(xg), p1.sy(math.tan(xg)), p1.sx(xg), p1.sy(math.sin(xg)), color=C["rust"], stroke_width=2.6, head_len=9, head_w=4.2)
    p1.label(0.92, math.tan(0.92), "tan x = x + x³/3 + o(x³)", dx=-8, dy=-12, size=18, fill=C["rust"], anchor="end")
    p1.label(1.06, 1.06, "y = x", dx=-6, dy=-10, size=18, fill=C["muted"], anchor="end")
    p1.label(0.95, math.sin(0.95), "sin x = x − x³/6 + o(x³)", dx=-8, dy=26, size=18, fill=C["teal"], anchor="end")
    p1.label(xg - 0.04, 0.98, "差 = ½x³ + o(x³)", dx=-4, size=18, fill=C["rust"], anchor="end")
    svg.text(x + w / 2, y + 382, "tan x − sin x 并非 0，而是 (1/3 − (−1/6))x³ = ½x³", size=19, fill=C["ink"], weight="700", anchor="middle")

    # Right: Wrong vs Right procedure
    x, y, w, h = svg.card(570, y0, 514, 464, "错解剖析与正确操作规则", title_color=C["rust"], num="②")
    # Wrong box
    svg.rect(x + 14, y + 12, w - 28, 128, rx=12, fill=C["rust_bg"], stroke=C["rust_bd"], stroke_width=1.6)
    svg.text(x + 30, y + 42, "✘ 错误替换（抹掉了 o(x) 中的三阶主部）", size=20, fill=C["rust"], weight="700")
    svg.text(x + 30, y + 78, "(tan x − sin x) / x³  ⟶  (x − x) / x³ = 0", size=20, fill=C["ink"], math_font=True)
    svg.text(x + 30, y + 112, "实质错把 (o(x) − o(x)) / x³ = o(x) / x³ 当成 0！", size=18.5, fill=C["rust"])

    # Right box 1: Factor
    svg.rect(x + 14, y + 156, w - 28, 108, rx=12, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.6)
    svg.text(x + 30, y + 186, "✔ 正法一：先提取公因子化减为乘", size=20, fill=C["olive"], weight="700")
    svg.text(x + 30, y + 220, "tan x − sin x = sin x · (1 − cos x) / cos x", size=19.5, fill=C["ink"], math_font=True)
    svg.text(x + 30, y + 248, "乘除因子逐个替换：x · (x²/2) / 1 = x³/2 ⇒ 极限 1/2", size=18.5, fill=C["olive"], weight="700")

    # Right box 2: Higher order Taylor
    svg.rect(x + 14, y + 280, w - 28, 104, rx=12, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.6)
    svg.text(x + 30, y + 310, "✔ 正法二：展开到高于分母阶数（x³）", size=20, fill=C["teal"], weight="700")
    svg.text(x + 30, y + 344, "(x + x³/3) − (x − x³/6) + o(x³) = x³/2 + o(x³)", size=19.5, fill=C["ink"], math_font=True)
    svg.text(x + 30, y + 372, "判据：余项除以分母必须趋于 0（o(x³)/x³ → 0）", size=18.5, fill=C["teal"], weight="700")

    svg.footer_notes(
        652,
        [
            "左图阴影清晰显示：tan x 向上偏离 y=x（+x³/3），sin x 向下偏离 y=x（−x³/6），两者一上一下合成 ½x³ 的间隙。",
            "口诀：乘除因子放心换，加减先提公因子或展开到不抵消的最低阶。",
        ],
        accent=C["rust"],
    )
    return svg.render()


def gen_10_review_cobweb() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 10 讲 · 第二章复习（作业评讲）",
        "典型递推数列的蛛网收敛图解",
        "左图：xₙ = sin xₙ₋₁（x₁ = 2）滑向原点 0；右图：xₙ₊₁ = √(6 + xₙ)（x₁ = 10）递减趋于 3",
        "teal",
    )

    # Left: x_1 = 2, x_n = sin(x_{n-1}) -> 0
    x, y, w, h = svg.card(36, y0, 514, 464, "作业 2 题 4：x₁ = 2，xₙ = sin xₙ₋₁ → 0", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -0.15,
        2.3,
        -0.15,
        2.15,
        xlabel="xₙ",
        ylabel="xₙ₊₁",
        xticks=[(0.5, "0.5"), (1.0, "1"), (1.5, "1.5"), (2.0, "2")],
        yticks=[(0.5, "0.5"), (1.0, "1"), (1.5, "1.5"), (2.0, "2")],
    )
    p1.curve(lambda t: t, 0, 2.2, color=C["muted"], stroke_width=2.0, dash="6,4")
    p1.curve(math.sin, 0, 2.2, color=C["teal"], stroke_width=3.2)
    vals = p1.cobweb(math.sin, 2.0, 5, color=C["rust"], width=2.2)
    p1.dot(0, 0, r=5.6, fill=C["olive"])
    p1.label(1.95, 0.35, "x₁=2", dx=0, dy=-8, size=18, fill=C["rust"], anchor="middle")
    p1.label(vals[1], vals[1], "x₂=sin 2≈0.91", dx=10, dy=6, size=18, fill=C["rust"])
    p1.label(1.85, math.sin(1.85), "y = sin x", dx=-4, dy=28, size=19, fill=C["teal"], anchor="end")
    p1.label(1.9, 1.98, "y = x", dx=-6, dy=-8, size=18, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "n≥2 时 0 < xₙ < 1 且 sin x < x ⇒ 严格递减趋于 0", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    # Right: x_1 = 10, x_{n+1} = sqrt(6 + x_n) -> 3
    x, y, w, h = svg.card(570, y0, 514, 464, "作业 3 题 1：x₁ = 10，xₙ₊₁ = √(6+xₙ) → 3", title_color=C["olive"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        10.8,
        0,
        10.5,
        xlabel="xₙ",
        ylabel="xₙ₊₁",
        xticks=[(3, "3"), (6, "6"), (10, "10")],
        yticks=[(3, "3"), (4, "4"), (6, "6"), (10, "10")],
    )
    g = lambda t: math.sqrt(6.0 + t)
    p2.curve(lambda t: t, 0, 10.4, color=C["muted"], stroke_width=2.0, dash="6,4")
    p2.curve(g, 0, 10.6, color=C["olive"], stroke_width=3.2)
    vals2 = p2.cobweb(g, 10.0, 4, color=C["rust"], width=2.3)
    p2.dot(3.0, 3.0, r=5.8, fill=C["teal"])
    p2.label(10.0, 0.2, "x₁=10", dx=-6, dy=-12, size=18, fill=C["rust"], anchor="end")
    p2.label(4.0, 4.0, "x₂=4", dx=10, dy=-6, size=18, fill=C["rust"])
    p2.label(3.0, 3.0, "不动点 L=3", dx=-10, dy=20, size=19, fill=C["teal"], anchor="end")
    p2.label(8.2, g(8.2), "y = √(6+x)", dx=0, dy=-14, size=19, fill=C["olive"], anchor="middle")
    p2.label(9.5, 9.6, "y = x", dx=-10, dy=-6, size=18, fill=C["muted"], anchor="end")
    svg.text(x + w / 2, y + 382, "x₁=10>3 时曲线在 y=x 下方，故 xₙ 严格递减且下界为 3", size=19, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：第 1 步 x₁=2 跨过 π/2 后，x₂=sin 2≈0.909 落入 (0,1)；此后因 sin x < x 恒在 y=x 下方，梯级单调滚向 0。",
            "右图：解方程 L = √(6+L) 得 L=3 或 −2，曲线位于第一象限故舍去 −2；初值 10 只需一步就降到 x₂=4，迅速逼近 3。",
        ],
    )
    return svg.render()


def gen_10_review_sinn_asymptote() -> str:
    svg = SvgCanvas(1120, 820)
    y0 = svg.header(
        "第 10 讲 · 第二章复习（作业评讲）",
        "证明 {sin n} 发散的窗口原理与斜渐近线几何图解",
        "左图：长度 π/2 > 1 的峰/谷窗口必落入整数；右图：(x²+1)/(x+1) = x−1 + 2/(x+1) 的两条渐近线",
        "plum",
    )

    # Left: {sin n} divergence windows
    x, y, w, h = svg.card(36, y0, 514, 464, "作业 3 题 4：{sin n} 必有无穷项 > √2/2 与 < −√2/2", title_color=C["teal"], num="①")
    p1 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        0,
        14.2,
        -1.35,
        1.35,
        xlabel="x",
        ylabel="sin x",
        xticks=[(math.pi, "π"), (2 * math.pi, "2π"), (3 * math.pi, "3π"), (4 * math.pi, "4π")],
        yticks=[(-1, "−1"), (-math.sqrt(2) / 2, "−√2/2"), (math.sqrt(2) / 2, "√2/2"), (1, "1")],
    )
    thr = math.sqrt(2) / 2
    # Shade windows (pi/4 + 2kpi, 3pi/4 + 2kpi) and (5pi/4 + 2kpi, 7pi/4 + 2kpi)
    for k in [0, 1]:
        a1, b1 = math.pi / 4 + 2 * k * math.pi, 3 * math.pi / 4 + 2 * k * math.pi
        svg.rect(p1.sx(a1), p1.sy(1.25), p1.sx(b1) - p1.sx(a1), p1.sy(-1.25) - p1.sy(1.25), fill=C["olive_bg"], opacity=0.65, clip=p1.clip)
        a2, b2 = 5 * math.pi / 4 + 2 * k * math.pi, 7 * math.pi / 4 + 2 * k * math.pi
        svg.rect(p1.sx(a2), p1.sy(1.25), p1.sx(b2) - p1.sx(a2), p1.sy(-1.25) - p1.sy(1.25), fill=C["rust_bg"], opacity=0.65, clip=p1.clip)
    p1.hline(thr, 0, 14.2, color=C["olive"], width=1.6, dash="5,4")
    p1.hline(-thr, 0, 14.2, color=C["rust"], width=1.6, dash="5,4")
    p1.curve(math.sin, 0, 14.1, color=C["slate"], stroke_width=2.4)
    # Plot integers n = 1..14
    for n in range(1, 15):
        v = math.sin(n)
        col = C["olive"] if v > thr else (C["rust"] if v < -thr else C["muted"])
        p1.dot(n, v, r=5.2 if abs(v) > thr else 3.6, fill=col)
        if abs(v) > thr:
            p1.label(n, v, str(n), dx=0, dy=-12 if v > 0 else 22, size=17, fill=col, anchor="middle")
    p1.label(4.6, 1.15, "窗宽 π/2≈1.57 > 1", size=18, fill=C["olive"], anchor="middle")
    svg.text(x + w / 2, y + 382, "两类子列分别满足 L ≥ √2/2 与 L ≤ −√2/2，矛盾 ⇒ 发散", size=18.5, fill=C["ink"], weight="700", anchor="middle", max_width=w - 14)

    # Right: Asymptote of (x^2+1)/(x+1)
    x, y, w, h = svg.card(570, y0, 514, 464, "作业 3 题 8：y = (x²+1)/(x+1) 的渐近线", title_color=C["plum"], num="②")
    p2 = Plot2D(
        svg,
        x + 12,
        y + 8,
        w - 24,
        340,
        -6.5,
        6.5,
        -9.0,
        7.5,
        xlabel="x",
        ylabel="y",
        xticks=[(-4, "−4"), (-1, "−1"), (2, "2"), (5, "5")],
        yticks=[(-6, "−6"), (-2, "−2"), (2, "2"), (6, "6")],
    )
    p2.vline(-1.0, -9, 7.5, color=C["rust"], width=2.0, dash="6,4")
    p2.curve(lambda t: t - 1.0, -6.4, 6.4, color=C["gold"], stroke_width=2.2, dash="7,4")
    p2.curve(lambda t: (t * t + 1) / (t + 1), -6.4, -1.24, color=C["plum"], stroke_width=3.2)
    p2.curve(lambda t: (t * t + 1) / (t + 1), -0.76, 6.4, color=C["plum"], stroke_width=3.2)
    p2.label(-1.0, 5.5, "竖直渐近线 x = −1", dx=-8, size=18, fill=C["rust"], anchor="end")
    p2.label(5.6, 3.3, "斜渐近线 y = x − 1", dx=-4, dy=20, size=18, fill=C["gold"], anchor="end")
    p2.label(4.6, 2.3, "余项 +2/(x+1)→0", dx=-4, dy=-42, size=18, fill=C["plum"], anchor="end")
    svg.text(x + w / 2, y + 382, "多项式长除得 y = (x−1) + 2/(x+1) ⇒ a=1, b=−1", size=19.5, fill=C["ink"], weight="700", anchor="middle")

    svg.footer_notes(
        652,
        [
            "左图：每个周期内高谷区间长度皆为 π/2 ≈ 1.57 > 1，故必至少捕获一个整数（如 1,2,8 与 4,5,11），无需解三角不等式即可抽子列。",
            "右图：x → ±∞ 时曲线贴近直线 y = x − 1（右侧从上方、左侧从下方逼近），在分母零点 x = −1 两侧分别趋于 ±∞。",
        ],
        accent=C["plum"],
    )
    return svg.render()


PART1_GENERATORS = {
    "00-two-pillars-calculus.svg": gen_00_two_pillars,
    "01-set-ops-and-cartesian.svg": gen_01_set_ops_cartesian,
    "02-injective-surjective-bijective.svg": gen_02_injective_surjective_bijective,
    "03-inverse-trig-branches.svg": gen_03_inverse_trig,
    "03-hyperbolic-functions.svg": gen_03_hyperbolic,
    "04-epsilon-n-strip.svg": gen_04_epsilon_n_strip,
    "04-squeeze-and-monotone.svg": gen_04_squeeze_monotone,
    "04-e-and-trig-area.svg": gen_04_e_and_trig_area,
    "05-nested-intervals-and-uncountable.svg": gen_05_nested_uncountable,
    "05-bw-cauchy-equivalence.svg": gen_05_bw_cauchy,
    "06-epsilon-delta-box.svg": gen_06_epsilon_delta,
    "06-sinx-over-x-and-heine.svg": gen_06_sinx_heine,
    "06-one-sided-and-24-types.svg": gen_06_onesided_24types,
    "07-removable-and-classification.svg": gen_07_removable_classification,
    "08-ivt-and-fixed-point.svg": gen_08_ivt_fixed_point,
    "08-uniform-continuity.svg": gen_08_uniform_continuity,
    "09-infinitesimal-growth-orders.svg": gen_09_infinitesimal_orders,
    "09-equivalent-replacement-pitfall.svg": gen_09_equiv_pitfall,
    "10-review-cobweb-iterations.svg": gen_10_review_cobweb,
    "10-review-sinn-and-asymptote.svg": gen_10_review_sinn_asymptote,
}

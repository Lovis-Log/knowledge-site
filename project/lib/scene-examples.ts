import { computeAttention, computeDijkstraSteps, evalMaclaurinPoly, evalShm, evalStandingWave,
  ex1ThresholdN, odeField } from "@/components/interactive/scenes/scene-math";
import { fourierPartialSum, solveMaxFlow, svd2, SVD_PRESETS } from "@/components/interactive/scenes/pro-math-models";
import { getAgentSnapshot, monteCarloRun, runAgentLoop } from "@/components/interactive/scenes/pro-cs-models";
import { backwardChoice, conduct, rod } from "@/components/interactive/scenes/local-steps";
import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";

// Only the selected, localized example is serialized into an authorized chapter.
export function workedExample(scene: string, {book, chapter}: SceneContext, lang: string): SceneSnapshot | undefined {
  const t = (zh: string, en: string) => lang === "en" ? en : zh;
  const sample = (title: string, rows: string[][], takeaway: string) => ({scene, title, rows, takeaway});
  const before = t("起点","Start"), after = t("结果","Result");
  switch (scene) {
    case "epsilon-n-compare": {
      const special = book === "campus-mathematical-analysis" && chapter === "04-sequences-and-limits";
      const eps = special ? 0.05 : 0.08;
      return sample(t("门限之后，每一项都入带吗？","Is every term beyond the cutoff inside?"),
        [["ε",String(eps), "N = " + ex1ThresholdN(eps)], [t("交替列","Alternating"),"−1, +1, …",special ? t("7 项入带","7 of 14 inside") : t("0 项入带","0 of 14 inside")]],
        special ? t("取充分门限 12。以 +1 为中心时，前 14 项中偶数项入带，奇数项出带。两条子列的极限不同。",
          "12 suffices. Around +1 only the seven even terms of the first 14 lie inside. Even and odd subsequences have different limits.") :
          t("左图取充分门限 7。交替列的两条子列分别恒为 −1 和 +1，不可能收敛到同一点。",
            "7 suffices on the left. The alternating sequence has distinct subsequential limits −1 and +1."));
    }
    case "ode-phase-field": {
      const [dx,dy] = odeField("damped-pendulum",2.3,0,0.35);
      return sample(t("角速度为零，摆会停住吗？","Does the pendulum stop at zero velocity?"),
        [[before, "θ = 2.3", "ω = 0"], [t("局部方向","Local field"),String(dx),dy.toFixed(3)]],
        t("阻尼系数 0.35。此刻角速度为零、角加速度为负，相点先向下走。反向积分是近似反推。",
        "With damping 0.35, velocity is zero but acceleration is negative. The state moves downward. Backward integration is approximate."));
    }
    case "derivative-secant":
      return sample(t("从哪一侧靠近？","Which side approaches the tangent?"),
        [["h","−0.10","0","+0.10"],[t("差商","Quotient"),"1.9","—","2.1"]],
        t("在抛物线的 (1, 1) 处，两侧斜率都趋于 2。重合时没有割线。",
          "At (1, 1) on the parabola, both slopes approach 2. Coincident points do not define a secant."));
    case "taylor-approx": {
      const p = evalMaclaurinPoly("sin",3,1.5);
      return sample(t("三阶近似漏了多少？","How far off is the cubic?"),
        [["x","1.5"],["sin x", Math.sin(1.5).toFixed(5)],["P₃(x)",p.toFixed(5)]],
        t("此点三阶近似偏低。固定观察点再升阶，不能把一次改善推广到收敛域外。",
          "The cubic undershoots here. Compare orders at a fixed point. One improvement says nothing beyond a convergence interval."));
    }
    case "linear-transform": {
      const area = chapter === "06-determinant";
      return sample(t("翻向会改变面积的符号吗？","Does orientation give area a sign?"),
        [[t("变换","Map"),"det A",t("面积","Area")],[before,area ? "6":"8",area ? "6":"8"],
          [t("压扁","Flatten"),"0","0"],[t("翻转","Flip"),"−6","6"]],
        t("单位方格的像面积等于行列式的绝对值，负号记下定向翻转。","The image of a unit square has area |det A|. A minus sign records reversed orientation."));
    }
    case "quadratic-principal-axes":
      return sample(t("一条主轴上的系数变号","One principal coefficient changes sign"),
        [["λ₁", "λ₂",t("类型","Type")],["3","1",t("正定","Positive definite")],["3","0",t("半正定","Semidefinite")],["3","−1",t("不定","Indefinite")]],
        t("第二个系数为零时，沿对应方向取非零向量也会得到零。重特征值下，主轴方向可以不唯一。",
          "At zero, a nonzero vector on that axis gives zero. Repeated eigenvalues allow different principal axes."));
    case "shm-phasor": {
      const first = evalShm(1,2,-Math.PI / 4,0);
      return sample(t("投影正向哪边移动？","Which way is the projection moving?"),
        [["φ","x","v"],["−45°",first.x.toFixed(3),first.v.toFixed(3)],["0°","1","0"]],
        t("振幅为 1，角频率为 2。投影向右，抵达最右端时速度为零。","Amplitude 1, angular frequency 2. The projection moves right until velocity vanishes at the extreme."));
    }
    case "standing-wave":
      return sample(t("哪个点始终不动？","Which point stays put?"),
        [["x","t = 0","t = 0.5T"],...[0,0.25].map(x=>[x+"λ", ...[0,0.5].map(t=>String(+evalStandingWave(1,x,t).y.toFixed(3)))])],
        t("两列波在四分之一波长处始终抵消。波腹上下振动，质点留在原横坐标。",
          "The waves cancel at a quarter wavelength. The antinode oscillates at a fixed horizontal position."));
    case "dijkstra-step": {
      const steps = computeDijkstraSteps();
      return sample(t("候选距离何时确定？","When is a distance final?"),
        [[before,"u = 0","v = ∞"],[after,"d = " + steps.at(-1)!.dist.d,"v = " + steps.at(-1)!.dist.v]],
        t("边权非负时，每步确定最小的未定标号。尚未选中的候选值仍可能变小。","With nonnegative edges, settle the smallest unsettled label. Other tentative labels can still fall."));
    }
    case "recursion-stack":
      return sample(t("谁先返回？","Which call returns first?"),
        [[t("调用","Calls"),"3! → 2! → 1!"],[t("返回","Returns"),"1 → 2 → 6"]],
        t("内层返回后，外层才能乘上自己的参数。再加一层 4! 得 24。","Each caller multiplies only after its child returns. One more level gives 4! = 24."));
    case "linked-list-insert":
      return sample(t("先接哪条边？","Which link comes first?"),[[before,"A → B → C"],["1","S → C"],["2","A → B → S → C"]],
        t("先让 S 记住 B 的原后继，再修改 B。若先改 B 再让 S 读 B 的新后继，就会指向自身。",
          "Save B’s old successor in S before changing B. Reading B’s new successor instead would point S back to itself."));
    case "riemann-sum-integral":
      return sample(t("左端点矩形漏掉哪一块？","What do left rectangles miss?"),
        [["x²","[0, 1]"],["n = 8","0.2734375"],[t("积分","Integral"),"0.33333…"]],
        t("函数在这段上递增，因此左端点低估。负值区间的矩形按负贡献相加。",
          "The function increases here, so left endpoints underestimate. Below the axis contributions are negative."));
    case "young-interference":
      return sample(t("从中央亮纹走多远？","How far from the central fringe?"),
        [["λ","532 nm"],["d","0.4 mm"],["L","1.5 m"],["Δx","1.995 mm"]],
        t("近轴下，光程差每增加一个波长，亮纹就向外移一个间距。半个波长对应第一条暗纹。",
          "Near the axis a wavelength of path difference gives one bright-fringe spacing. Half a wavelength gives the first dark fringe."));
    case "euler-handshake":
      return sample(t("添一条边会多几次握手计数？","How does one more edge affect degrees?"),
        [[t("边数","Edges"),"6","7"],[t("度数和","Degree sum"),"12","14"]],
        t("六点环每点度为 2。添一条对角线，两端各增加 1。","Every degree in the six-cycle is 2. One diagonal adds 1 at each end."));
    case "gradient-descent":
      return sample(t("步长怎样改变下一点？","How does the step size change the next point?"),
        [[before,"2.4","2.1"],["η = 0.15","2.04","1.785"],["η = 2","−2.4","−2.1"]],
        t("在各向同性碗面上，普通梯度下降每步把坐标乘以 1 − η。步长为 2 时来回振荡。",
          "On the isotropic bowl each plain step multiplies both coordinates by 1 − η. At 2 the iterates alternate."));
    case "nash-payoff-matrix":
      return sample(t("猜硬币有纯策略均衡吗？","Is there a pure equilibrium in matching pennies?"),
        [["",t("正","H"),t("反","T")],[t("正","H"),"1, −1","−1, 1"],[t("反","T"),"−1, 1","1, −1"]],
        t("同行动时列玩家想换，不同行动时行玩家想换。没有一格同时是双方的最佳响应。",
          "Column switches on a match and row switches on a mismatch. No cell is a mutual best response."));
    case "attention-weights": {
      const row = computeAttention(lang === "en" ? "en":"zh",8,true,1,false).weights[1];
      return sample(t("第二个查询看向哪里？","Where does query two attend?"),
        row.map((v,i)=>["k"+(i+1),(100*v).toFixed(2)+"%"]),
        t("未遮蔽时先缩放，再对同一行归一化。原始权重和为 1，显示百分比有舍入。","Scale before normalizing the unmasked row. The weights sum to one before rounding."));
    }
    case "fourier-epicycles":
      return sample(t("末端如何给出部分和？","How does the tip give the partial sum?"),
        [["θ","0.9 rad"],... [1,3,5].map(n=>["n = "+n,fourierPartialSum("square",n,0.9).toFixed(4)])],
        t("按同一相位相加。有限项截断仍有误差，尤其在方波跳跃附近。","Add at the same phase. Truncation leaves an error, especially near a jump."));
    case "svd-geometry": {
      const {sigma} = svd2(SVD_PRESETS[0].matrix);
      return sample(t("单位圆的两条半轴","Two semiaxes of the unit circle’s image"),
        [["Vᵀ","1","1"],["Σ",...sigma.map(x=>x.toFixed(3))],["U",...sigma.map(x=>x.toFixed(3))]],
        t("正交变换保持长度，只有中间一步伸缩。一个奇异值为零时，像退化成线段或点。","Orthogonal factors preserve lengths. The middle step scales. A zero singular value collapses the image to a segment or point."));
    }
    case "max-flow-augment": {
      const trace = solveMaxFlow("classic-6");
      return sample(t("还能增加流量吗？","Can the flow increase further?"),
        [[before,"0"],[t("终流","Final flow"),String(trace.maxFlow)],[t("割容量","Cut capacity"),String(trace.minCutCapacity)]],
        t("每次只增广路径的瓶颈量。终流达到割给出的上界，反向残量允许撤回早先的分配。","Augment by the bottleneck. The final flow meets the cut bound. Reverse residuals allow earlier assignments to be undone."));
    }
    case "huffman-tree-builder":
      return sample(t("为什么最小两项先成为兄弟？","Which two weights merge first?"),
        [["1","5 + 9","14"],["2","12 + 13","25"],["3","14 + 16","30"]],
        t("每轮把合并结果放回，再选最小两项。叶子编码不会是另一片叶子的前缀。","Reinsert each sum before picking the next two minima. A leaf code cannot prefix another leaf code."));
    case "agent-loop-budget": {
      const turn = getAgentSnapshot(runAgentLoop({mode:"stable",thresholdPct:80,autoCompaction:true}),8)!;
      return sample(t("第 8 轮有哪些输入命中缓存？","Which inputs hit the cache on turn 8?"),
        [[t("输入","Input"),String(turn.inputTokens)],[t("命中","Cached"),String(turn.cachedTokens)],[t("未命中","Uncached"),String(turn.uncachedTokens)]],
        t("稳定前缀，压缩阈值 80%。这是当轮输入，不能与累计用量相加。费用只作模拟。","Stable prefix, 80% threshold. These are per-turn inputs, already counted in the total. Costs are simulated."));
    }
    case "monte-carlo-pi": {
      const stats = monteCarloRun("quarter-circle",42,1000).summary;
      return sample(t("固定种子 42 后能否复现？","Can you repeat the run with seed 42?"),
        [["n","1000"],[t("命中","Hits"),String(stats.hits)],["π ≈",String(stats.estimate)]],
        t("命中率乘 4 估计圆周率。样本增至四倍，典型误差约减半，单次误差仍可能上升。",
          "Multiply the hit rate by four. Quadrupling the sample roughly halves typical error. A single run can still get worse."));
    }
    case "heat-stencil":
      return sample(t("先比较三个内点的温度","Compare the three interior nodes"),
        [["0",...rod.slice(1,4).map(String)],["1",...conduct(rod,0.25).slice(1,4).map(String)]],
        t("两端固定为 0 °C，步长系数 0.25。中心从 80 降到 40 °C，两个邻点同时升到 20 °C。","Ends fixed at 0 °C, step ratio 0.25. The centre falls from 80 to 40 °C and both neighbours reach 20 °C together."));
    case "backward-choice":
      return sample(t("只改变对零报价的回应","Change only the reply to zero"),
        [[t("回应","Reply"),t("报价","Offer"),t("支付","Payoffs")],...[false,true].map(yes=>{
          const b = backwardChoice(yes).best;
          return [yes ? t("接受","Accept") : t("拒绝","Reject"), String(b.offer), b.proposer+", "+b.responder];
        })],t("回应者面对零报价时无差异。提议者沿各分支倒推，能得到两种不同的最优报价。","The responder is indifferent at zero. Working backwards gives two different optimal offers."));
  }
}

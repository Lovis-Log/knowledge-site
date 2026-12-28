---
slug: "07-oj-lab-01"
title: "第一次线下实验（条件分支、分类与计费）"
summary: "用条件分支处理分类、计费、时间差与方程求根。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "02"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1qm6T_UGDMynjY6lCzuw0XcwSBqxGOQVP"
---

截止 2026-10-11 ｜ A–H 共 8 题

## A

<!-- homework-topic: 判断三角形类型 -->

> **题目**　**判断三角形类型**
>
> 多组输入，每行三个实数 `a b c`，读到文件结束。每组输出一行类别：
>
> `Not a triangle` / `Equilateral triangle` / `Isosceles triangle` / `Right triangle` / `Scalene triangle`。
>
> `3 4 5` 输出 `Right triangle`，`1 2 3` 输出 `Not a triangle`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    double a, b, c;
    while (cin >> a >> b >> c) {
        if (a + b <= c || a + c <= b || b + c <= a) {
            cout << "Not a triangle" << endl;
        } else if (a == b && b == c) {
            cout << "Equilateral triangle" << endl;
        } else if ((a == b && c != a) || (a == c && b != a) || (b == c && a != b)) {
            cout << "Isosceles triangle" << endl;
        } else if (a * a + b * b == c * c || a * a + c * c == b * b || b * b + c * c == a * a) {
            cout << "Right triangle" << endl;
        } else {
            cout << "Scalene triangle" << endl;
        }
    }

    return 0;
}
```

**解析**

三条边长以任意顺序给出，且几类三角形之间存在包含关系（等边必然等腰，等腰也可能同时是直角）。因此代码用一条逐级收窄的 `if / else if` 链，按「非法 → 等边 → 等腰 → 直角 → 一般」的优先级筛选，确保每组只输出唯一类别。

| 判定顺序 | 类别 | 核心条件 | 典型算例 |
| --- | --- | --- | --- |
| 1 | 不能构成三角形 | 任两边之和不大于第三边 | `1 2 3`、`0 0 0` |
| 2 | 等边三角形 | 三边全相等 | `2 2 2` |
| 3 | 等腰三角形 | 恰有两边相等 | `2 2 3` |
| 4 | 直角三角形 | 任两边平方和等于第三边平方 | `3 4 5`、`6 8 10` |
| 5 | 不等边三角形 | 以上皆不满足 | `2 3 4` |

因为输入不保证第三个数最大，三角形不等式和勾股定理都要把三种组合全部写齐。`0 0 0` 或含负数的退化数据不需要额外写正数检查，它们会在第一级因两边之和不大于第三边被直接挡掉。

> **易错点**：等边必须在等腰之前判断，否则 `2 2 2` 会落进等腰分支；等腰直角三角形也会因分支顺序优先输出 `Isosceles triangle`。此外，代码直接对 `double` 做 `==` 判等，整数勾股数（如 `3 4 5`）没有问题，但像 `1 2 2.23606798` 这类近似实数会因浮点舍入误差落到 `Scalene triangle`。

## B

<!-- homework-topic: 24 小时制时间差计算器 -->

> **题目**　**24 小时制时间差计算器**
>
> 多组输入，每行 `h1 m1 h2 m2`，输出 `Duration: X hours Y minutes`。
>
> 结束时刻早于开始时刻时视为跨过午夜。`10 30 12 10` 输出 `Duration: 1 hours 40 minutes`，`23 50 0 10` 输出 `Duration: 0 hours 20 minutes`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int h1, m1, h2, m2, X, Y;
    while (cin >> h1 >> m1 >> h2 >> m2) {
        if (h1 < h2 && m1 > m2) {
            X = h2 - h1 - 1;
            Y = (60 - m1) + m2;
        } else if (h1 <= h2 && m1 <= m2) {
            X = h2 - h1;
            Y = m2 - m1;
        } else if (h1 > h2 && m1 > m2) {
            X = 23 - h1 + h2;
            Y = 60 - m1 + m2;
        } else if (h1 > h2 && m1 <= m2) {
            X = 24 - h1 + h2;
            Y = m2 - m1;
        } else if (h1 == h2 && m1 > m2) {
            X = 23;
            Y = 60 - m1 + m2;
        }

        cout << "Duration: " << X << " hours " << Y << " minutes" << endl;
    }

    return 0;
}
```

**解析**

计算 24 小时制时间差有两个难点：一是结束分钟小于开始分钟时要向小时借 1 小时（分钟补 60，小时少 1）；二是结束时刻早于开始时刻时要视作跨过午夜（小时补 24）。代码把「小时的大小关系」与「分钟是否够减」组合成五个互斥分支，完整覆盖全部六种组合。

![24 小时制时间差的跨午夜时间轴与五分支覆盖表](/images/cpp-oj06/07-b-time-diff-cases.webp)

核对几组关键边界：`10 30 12 10` 属于同日借位，小时减 1 得 1、分钟得 40；`23 50 0 10` 跨午夜且借位，小时为 $23 - 23 + 0 = 0$、分钟为 20；起止完全相同如 `8 15 8 15` 落入第二支，得 `0 hours 0 minutes`；而 `10 40 10 20` 虽然小时相同，结束却早于开始，落入第五支得 `23 hours 40 minutes`。

> **易错点**：第五支 `h1 == h2 && m1 > m2` 极易遗漏。一旦漏写，这类输入无法命中前四支，`X` 和 `Y` 会直接输出上一组的残留值（首组则是未初始化垃圾值）。另外，输出固定使用复数 `hours` 和 `minutes`，即使数值为 1 也不改单数。

## C

<!-- homework-topic: BMI 指数分类器 -->

> **题目**　**BMI 指数分类器**
>
> 首行组数 `n`，随后 `n` 行，每行 `w h`（体重在前，身高在后）。
>
> 每组输出 `<bmi> <分类>`，`bmi` 保留两位小数，分类取自 `Underweight` / `Normal weight` / `Overweight` / `Obesity`。
>
> `60 1.7` 输出 `20.76 Normal weight`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int n;
    cin >> n;

    while (n--) {
        double h, w, bmi;
        cin >> w >> h;
        bmi = w / (h * h);

        cout << fixed << setprecision(2) << bmi << " ";

        if (bmi < 18.5) {
            cout << "Underweight" << endl;
        } else if (bmi < 24) {
            cout << "Normal weight" << endl;
        } else if (bmi < 28) {
            cout << "Overweight" << endl;
        } else {
            cout << "Obesity" << endl;
        }
    }

    return 0;
}
```

**解析**

程序先读入组数 `n`，用 `while (n--)` 依次处理每组体重 `w` 和身高 `h`，按 $\mathrm{BMI} = \dfrac{w}{h^2}$ 算出实数值后，先按两位小数输出，再按从低到高的阈值分档。因为使用 `else if` 链，后面的区间自动继承前面排除掉的下界，不必重复写双侧范围。

| BMI 区间 | 输出分类 | 临界点归属 |
| --- | --- | --- |
| $\mathrm{BMI} < 18.5$ | `Underweight` | — |
| $18.5 \le \mathrm{BMI} < 24$ | `Normal weight` | 恰好 18.5 落入本档 |
| $24 \le \mathrm{BMI} < 28$ | `Overweight` | 恰好 24 落入本档 |
| $\mathrm{BMI} \ge 28$ | `Obesity` | 恰好 28 落入本档 |

例如 `60 1.7` 算得约 `20.7612`，保留两位小数后输出 `20.76 Normal weight`。

> **易错点**：读入顺序是体重在前、身高在后，写成 `cin >> h >> w` 会把两者对调。另外，`fixed << setprecision(2)` 只改变显示精度，不修改内存中的 `bmi` 值，因此判档仍以原始未舍入的 `bmi` 为准（如 `23.999` 虽打印成 `24.00`，分类仍属 `Normal weight`）。代码默认 `h > 0` 且 `n >= 0`，未额外检查除零。

## D

<!-- homework-topic: 检查字符类型 -->

> **题目**　**检查字符类型**
>
> 逐个读入字符直到文件结束，每个字符输出一行类别：`Lowercase letter` / `Uppercase letter` / `Number` / `Other character`。换行符不输出。
>
> 输入 `aA1 ?`（行内有一个空格）输出五行，其中空格和 `?` 都是 `Other character`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    char ch;
    while (cin.get(ch)) {
        if (ch == '\n') {
            continue;
        }

        if (ch >= 97 && ch <= 122) {
            cout << "Lowercase letter" << endl;
        } else if (ch >= 65 && ch <= 90) {
            cout << "Uppercase letter" << endl;
        } else if (ch >= 48 && ch <= 57) {
            cout << "Number" << endl;
        } else {
            cout << "Other character" << endl;
        }
    }

    return 0;
}
```

**解析**

题目要求把行内空格也当作「其他字符」输出，因此不能用会自动跳过空白的 `cin >> ch`，而要改用逐字符读取的 `cin.get(ch)`。读到换行符 `'\n'` 时直接 `continue` 跳过，其余字符依据连续的 ASCII 码区间分类。

| 字符类别 | ASCII 码区间 | 等价字符区间 | 输出文本 |
| --- | --- | --- | --- |
| 小写字母 | `97–122` | `'a'–'z'` | `Lowercase letter` |
| 大写字母 | `65–90` | `'A'–'Z'` | `Uppercase letter` |
| 数字字符 | `48–57` | `'0'–'9'` | `Number` |
| 其他字符 | 其余所有非换行字符 | 空格、标点、制表符等 | `Other character` |

输入 `aA1 ?` 时依次读到 `a`、`A`、`1`、空格和 `?`，输出对应五行，随后行尾的换行符被跳过，读到文件结束时循环自然退出。

> **易错点**：用 `cin >> ch` 会静默吞掉行内空格导致少输出一行；若忘了过滤 `'\n'`，每行末尾又会多出一条 `Other character`。判断区间端点务必包含等号，写成严格小于会漏掉 `z`、`Z` 或 `9`。

## E

<!-- homework-topic: 包裹计费 -->

> **题目**　**包裹计费**
>
> 多组输入，每行 `weight zone`，`zone` 为 `A` 或 `B`。输出 `Total shipping fee is N`；地区不是 A、B 时输出 `Invalid zone`。
>
> 重量按整公斤向上取整后计费。`2.1 A` 输出 `Total shipping fee is 16`，`5 B` 输出 `Total shipping fee is 35`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int main() {
    char ch;
    double weight;
    while (cin >> weight >> ch) {
        int w = ceil(weight);

        if (ch == 'A' && w == 1) {
            cout << "Total shipping fee is " << 10 << endl;
        } else if (ch == 'A' && w > 1) {
            cout << "Total shipping fee is " << (10 + 3 * (w - 1)) << endl;
        } else if (ch == 'B' && w == 1) {
            cout << "Total shipping fee is " << 15 << endl;
        } else if (ch == 'B' && w > 1) {
            cout << "Total shipping fee is " << (15 + 5 * (w - 1)) << endl;
        } else {
            cout << "Invalid zone" << endl;
        }
    }

    return 0;
}
```

**解析**

包裹计费的核心是先用 `<cmath>` 里的 `ceil(weight)` 把浮点重量向上取整为整公斤数 `w`（如 `2.1` 变为 3，`2.0` 仍为 2），再按地区套用「首重 + 续重 × 超出公斤数」的线性公式。

| 地区 | 首重（$w = 1$） | 续重公式（$w > 1$） | 样例验证 |
| --- | --- | --- | --- |
| `A` | 10 元 | $10 + 3(w - 1)$ | `2.1 A` → $w = 3$ → 16 元 |
| `B` | 15 元 | $15 + 5(w - 1)$ | `5 B` → $w = 5$ → 35 元 |

整公斤边界如 `1 A` 得 10、`1 B` 得 15、`2.0 A` 得 13，金额均为整数直接输出。

> **易错点**：兜底的 `else` 同时承接了「地区非法（含小写 `a`、`b`）」和「重量非正（`w <= 0`，如 `0 A`）」两种情形，都会输出 `Invalid zone`。若图省事把 `w == 1` 放宽成 `w <= 1`，则会把 0 公斤或负重量误算成首重收费。

## F

<!-- homework-topic: 电影票价 -->

> **题目**　**电影票价**
>
> 读入年龄与节假日标记，`Y` 表示节假日。基础票价 60 元，节假日加 20 元，12 岁以下半价，65 岁及以上七折。
>
> 输出 `The ticket price is X`，`X` 保留一位小数。`10 Y` 输出 `The ticket price is 40.0`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int age;
    double price = 60;
    char ch;
    cin >> age >> ch;

    if (ch == 'Y') {
        price += 20;
    }

    if (age < 12) {
        price *= 0.5;
    } else if (age >= 65) {
        price *= 0.7;
    }

    cout << "The ticket price is " << fixed << setprecision(1) << price << endl;

    return 0;
}
```

**解析**

最终票价分两步叠加：先看是否为节假日决定是否在 60 元基础上加 20 元，再按年龄乘以折扣系数（12 岁以下乘 0.5，65 岁及以上乘 0.7，12–64 岁保持原价）。这两步顺序不能颠倒——以 `10 Y` 为例，先加价再半价得到 $(60 + 20) \times 0.5 = 40.0$，若反过来先半价再加价会错得 `50.0`。

核对边界：`10 N` 得 `30.0`，`12 Y` 刚好不享儿童半价得 `80.0`，`64 N` 得 `60.0`，`65 N` 享七折得 `42.0`，`70 Y` 得 `56.0`。

> **易错点**：节假日标记严格区分大小写，只有大写 `'Y'` 才加价；输出时若漏掉 `fixed`，单独写 `setprecision(1)` 会变成保留一位有效数字而非一位小数。另外程序只执行了一次 `cin >> age >> ch`，仅处理单组数据。

## G

<!-- homework-topic: 自动售货机 -->

> **题目**　**自动售货机**
>
> 读入商品编号与投币金额：`A` 3 元、`B` 5 元、`C` 2 元。
>
> 成交输出 `Purchase successful.Your change is N yuan.`；金额不足输出 `Insufficient funds.You are short by N yuan.`；编号非法输出 `Invalid item code.`。
>
> `A 3` 输出 `Purchase successful.Your change is 0 yuan.`
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    char ch;
    int n;
    cin >> ch >> n;

    if (ch == 'A') {
        if (n >= 3) {
            cout << "Purchase successful.Your change is " << (n - 3) << " yuan." << endl;
        } else {
            cout << "Insufficient funds.You are short by " << (3 - n) << " yuan." << endl;
        }
    }

    if (ch == 'B') {
        int a = 5;
        if (n >= 5) {
            cout << "Purchase successful.Your change is " << (n - 5) << " yuan." << endl;
        } else {
            cout << "Insufficient funds.You are short by " << (5 - n) << " yuan." << endl;
        }
    }

    if (ch == 'C') {
        int a = 2;
        if (n >= 2) {
            cout << "Purchase successful.Your change is " << (n - 2) << " yuan." << endl;
        } else {
            cout << "Insufficient funds.You are short by " << (2 - n) << " yuan." << endl;
        }
    }

    if (ch != 'A' && ch != 'B' && ch != 'C') {
        cout << "Invalid item code." << endl;
    }

    return 0;
}
```

**解析**

程序读入商品编号 `ch` 和投币金额 `n` 后，用四个彼此互斥的独立 `if` 分别处理商品 `A`（3 元）、`B`（5 元）、`C`（2 元）以及非法编号。合法商品内部只做一次大小比较：金额够就输出找零 `n - 价格`，不足就输出差额 `价格 - n`。

代入验证：`A 3` 恰好买下、找零 0 元；`A 2` 差 1 元；`B 7` 找零 2 元；`C 1` 差 1 元；`D 10` 或小写 `a 5` 均落入最后一条非法编号分支。

> **易错点**：输出文案必须逐字符对齐样例——原代码里 `successful.Your` 和 `funds.You` 在句号后**没有空格**，而 `yuan.` 前有空格。另外，原代码在 `B`、`C` 分支里声明了未使用的局部变量 `int a`，属于冗余残留；程序也只处理单组输入。

## H

<!-- homework-topic: 一元二次方程实数根求解器 -->

> **题目**　**一元二次方程实数根求解器**
>
> 多组输入，每行 `a b c`，输出方程根的情况，数值保留两位小数：
>
> `Two distinct real roots: x1 = … , x2 = …` / `One real root: x = …` / `No real roots` / `Linear equation, one root:x= …` / `Infinite solutions` / `No solution`。
>
> `1 -3 2` 输出 `Two distinct real roots: x1 = 1.00, x2 = 2.00`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
#include <cmath>
#include <iomanip>
using namespace std;

// 将 -0.0 统一转为 +0.0
double fixZero(double x) {
    if (x == 0.0) {
        return 0.0;
    }
    return x;
}

int main() {
    double a, b, c, d, x1, x2;

    cout << fixed << setprecision(2);

    while (cin >> a >> b >> c) {
        if (a == 0 && b != 0) {
            cout << "Linear equation, one root:x= " << (-c / b) << endl;
        } else if (a == 0 && b == 0) {
            if (c != 0) {
                cout << "Infinite solutions" << endl;
            } else {
                cout << "No solution" << endl;
            }
        } else {
            d = b * b - 4 * a * c;
            if (d > 0) {
                x1 = (-b - sqrt(d)) / (2 * a);
                x2 = (-b + sqrt(d)) / (2 * a);
                cout << "Two distinct real roots: x1 = " << x1 << ", x2 = " << x2 << endl;
            } else if (d == 0) {
                cout << "One real root: x = " << -b / (2 * a) << endl;
            } else {
                cout << "No real roots" << endl;
            }
        }
    }

    return 0;
}
```

**解析**

求解 $ax^2 + bx + c = 0$ 时，不能一上来就套求根公式：一旦 $a = 0$，分母 $2a$ 会除零，方程也退化为一次方程或常数等式。代码在循环前统一设定两位小数输出格式，循环内先按 $a$ 是否为 0 分两级讨论，再在 $a \ne 0$ 时依据判别式 $d = b^2 - 4ac$ 的符号区分两实根、重根与无实根。

![一元二次方程的两级分类与原程序易错点](/images/cpp-oj06/07-h-quadratic-branches.webp)

常规算例验证：`1 -3 2` 算得 $d = 1$，输出 `x1 = 1.00, x2 = 2.00`；`1 2 1` 算得 $d = 0$，输出重根 `-1.00`；`1 0 1` 的 $d = -4$，输出无实根；`0 2 -4` 退化为一次方程，解得 `2.00`。

> **易错点**：原程序存在几处与数学事实或边界要求不符的细节，对照复习时务必留意：
> 1. 当 $a = b = 0$ 时方程退化为 $c = 0$，数学上 $c = 0$ 是恒等式（无限解）、$c \ne 0$ 是矛盾式（无解）；原代码把 `c != 0` 与 `else` 的两句输出**写反了**。
> 2. 文件开头定义了消除 `-0.0` 的 `fixZero`，但在 `main` 中从未调用，因此输入 `1 0 0` 会输出 `x = -0.00`。
> 3. 当 $a < 0$ 且 $d > 0$ 时，分母 $2a$ 为负，按原式算出的 `x1` 反而大于 `x2`（例如 `-1 3 -2` 会输出 `x1 = 2.00, x2 = 1.00`）。
> 4. 一次方程分支的固定文本 `one root:x= ` 冒号后无空格、等号后有空格，与二次方程的 `x = ` 略有不同；直接用 `==` 判断浮点判别式 `d == 0` 在非精确浮点输入下也可能漏判。

> **理解关键**：解一元二次方程要先按最高次项系数 `a` 分类：`a == 0` 时退化为一次方程甚至恒等式，必须先处理；只有 `a != 0` 才能用判别式 `d = b * b - 4 * a * c` 判断实根个数。且 `a < 0` 时 `x1 = (-b - sqrt(d)) / (2 * a)` 与 `x2 = (-b + sqrt(d)) / (2 * a)` 的大小顺序会反过来，需要额外比较或交换。

## 总结

- **先写全分类，再检查兜底归属**：无论是三角形的优先级链、时间差的五分支覆盖表，还是方程先判 $a = 0$ 再判 $d$，先画出所有输入组合的划分矩阵，就能一眼发现漏掉的分支（如时间差里的 `h1 == h2 && m1 > m2`）或写反的逻辑（如 $a = b = 0$ 时的 $c = 0$）。
- **把输出格式当作题意本身**：空格、句号、大小写、`fixed` 与 `setprecision` 的配合都要逐字符对照样例，不能只验算数值。
- **浮点数与负零**：边长和系数都是整数且中间结果未溢出时，可以精确比较平方和或判别式。使用浮点数时，按题目精度和数据量级设容差，输出前再处理会舍入成 `-0.00` 的值。

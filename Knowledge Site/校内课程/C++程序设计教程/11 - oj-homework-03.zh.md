---
slug: "11-oj-homework-03"
title: "第三次作业（函数、递推与搜索）"
summary: "函数、递推、组合数、搜索与字典序。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "06"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1IxOINXTMFDM_CtI5aqu5UYuMuAXhxbj8"
---

A–J 共 10 题。

## A

<!-- homework-topic: 双曲正弦 -->

> **题目**　**双曲正弦**
>
> 已知 $y=\frac{\mathrm{sh}(1+\mathrm{sh}(x))}{\mathrm{sh}(2x)+\mathrm{sh}(3x)}$，其中 sh 为双曲正弦函数，即 $\mathrm{sh}(t)=\dfrac{e^t-e^{-t}}{2}$，编写一个程序，输入 x 的值，求 y 的值。
>
> 注意：测试数据有多组输入，x、y 的数值类型都为 double 类型。
>
> **输入**
>
> x
>
> **输出**
>
> y
>
> **样例输入**
>
> ```text
> 1
> ```
>
> **样例输出**
>
> ```text
> 0.318451
> ```
>
> **提示**
>
> e的次方可以用cmath头文件的exp函数，例如计算 $e^t$，可以写 exp(t)

**解答**

```cpp
#include <iostream>
#include <cmath>
using namespace std;

inline double sh(double t) {
    return (exp(t) - exp(-t)) / 2;
}

int main() {
    double x;

    while (cin >> x) {
        double y;
        y = sh(1 + sh(x)) / (sh(2 * x) + sh(3 * x));
        cout << y << endl;
    }
}
```

**解析**

题目给出显式解析式且各组测试相互独立，把双曲正弦单独封装成函数 `sh`，主程序循环读入 `x` 后直接代入即可。加上 `inline` 只是建议编译器内联展开，不会改变计算精度或行为。

编写表达式时要看清嵌套层级：分子是先算出 $\mathrm{sh}(x)$，加 $1$ 后再整体送入 `sh`；分母则是两个函数值相加，而不是把 $2x$ 与 $3x$ 合并后再求一次双曲正弦。输出沿用默认浮点格式（通常保留 6 位有效数字），输入 $0.5$ 时输出约 `0.659523`。

需要留意两类数值边界。一是分母零点：由于 $\mathrm{sh}$ 是严格递增的奇函数，$\mathrm{sh}(2x) + \mathrm{sh}(3x) = 0$ 仅在 $x = 0$ 处成立，此时分子为 $\mathrm{sh}(1) > 0$，除法得到 `inf`。二是指数溢出：分子嵌套了两层指数，增长极快，到 $x = 8$ 时 $1 + \mathrm{sh}(8) \approx 1491$，$e^{1491}$ 已超出 `double` 上限，结果为 `inf`；当 $|x|$ 大到 $300$ 时分母也同时溢出，出现 `inf / inf` 即 `nan`。

> **易错点**：表达式嵌套括号必须与公式一致——分子是 `sh(1 + sh(x))`，分母是 `sh(2 * x) + sh(3 * x)`，把 `1 + sh(x)` 写到 `sh` 外面或把分母写成 `sh(2 * x + 3 * x)` 都会得到错误值；`inline` 只是给编译器的优化建议，不能修复这类括号错误。

## B

<!-- homework-topic: 求和运算 -->

> **题目**　**求和运算**
>
> 输入 m、n 和 p 的值，求 $s=\frac{1+2+\cdots+m+1^3+2^3+\cdots+n^3}{1^5+2^5+\cdots+p^5}$ 的值。注意判断运算中的溢出。
>
> 注意：测试数据有多组输入。
>
> 提示：int 类型的最大值可以用 INT_MAX 表示，需要 `#include<climits>`，单独的次方运算保证不会溢出。保留四位小数需要 `#include<iomanip>`，可以参考代码：
>
> `cout << fixed << setprecision(4) << s << endl;`
>
> **输入**
>
> 三个整数m、n、p
>
> **输出**
>
> s，类型为double，保留4位小数；若出现数值溢出，则输出Overflow。
>
> **样例输入**
>
> ```text
> 1 2 3
> 2 3 4
> 1 200 300
> ```
>
> **样例输出**
>
> ```text
> 0.0362
> 0.0300
> Overflow
> ```

**解答**

```cpp
#include <iostream>
#include <iomanip>
#include <climits>
using namespace std;

long long sum1(int m) {        // 防止在加的过程中溢出，直接定义 long long
    long long sum = 0;         // sum 要定义在 for 循环之外，加法一定要初始化 sum 为 0！！！
    for (int i = 1; i <= m; i++) {
        sum += (long long)i;
    }
    return sum;                // return 放在 for 循环之外
}

long long sum3(int n) {
    long long sum = 0;
    for (int i = 1; i <= n; i++) {
        sum += (long long)i * i * i;    // 3 个 int 相乘，结果还是 int，不会自动变成 long long，过程中可能溢出
    }
    return sum;
}

long long sum5(int p) {
    long long sum = 0;
    for (int long long i = 1; i <= p; i++) {
        sum += (long long)i * i * i * i * i;
    }
    return sum;
}

int main() {
    int a, b, c;

    while (cin >> a >> b >> c) {
        long long x, y, z, s;
        double res;

        x = sum1(a);
        y = sum3(b);
        z = sum5(c);
        s = x + y;

        if (x > INT_MAX || y > INT_MAX || z > INT_MAX || s > INT_MAX) {    // 一次性枚举出所有溢出情况，使代码更简洁
            cout << "Overflow" << endl;
            continue;
        }

        res = (double)s / z;    // s 和 z 都是整型，直接相除会先做整数除法，所以需要做类型转换
        cout << fixed << setprecision(4) << res << endl;
    }
}

/*
#include <iostream>
#include <iomanip>   // 用于格式化输出
#include <climits>   // 用于使用 INT_MAX

using namespace std;

int main() {
    int m, n, p;

    // 处理多组输入
    while (cin >> m >> n >> p) {
        long long numerator = 0;   // 使用 long long 防止中间累加过程溢出
        long long denominator = 0; // 虽然题目分母是 p^5，但用 long long 更安全
        bool isOverflow = false;

        // 1. 计算分子：(1 + 2 + ... + m) + (1^3 + 2^3 + ... + n^3)
        // 计算 1 到 m 的和
        for (int i = 1; i <= m; ++i) {
            numerator += i;
            if (numerator > INT_MAX) { // 检查是否超过 int 最大值
                isOverflow = true;
                break;
            }
        }

        // 如果没有溢出，继续累加 1 到 n 的立方和
        if (!isOverflow) {
            for (int i = 1; i <= n; ++i) {
                // 注意：这里不能直接写 i*i*i，因为 i 可能很大，i*i*i 会在计算过程中作为 int 溢出
                // 应该将其转换为 long long 进行乘法
                long long cube = (long long)i * i * i;
                numerator += cube;
                if (numerator > INT_MAX) {
                    isOverflow = true;
                    break;
                }
            }
        }

        // 2. 计算分母：1^5 + 2^5 + ... + p^5
        if (!isOverflow) {
            for (int i = 1; i <= p; ++i) {
                // 同样，使用 long long 进行乘法防止计算 i^5 时溢出
                long long power5 = (long long)i * i * i * i * i;
                denominator += power5;
                if (denominator > INT_MAX) {
                    isOverflow = true;
                    break;
                }
            }
        }

        // 3. 输出结果
        if (isOverflow) {
            cout << "Overflow" << endl;
        } else {
            // 题目要求 s 类型为 double，保留四位小数
            double s = (double)numerator / denominator;
            cout << fixed << setprecision(4) << s << endl;
        }
    }

    return 0;
}
*/
```

**解析**

核心难点在于**溢出判断不能等 `int` 真的溢出后再测**——有符号 `int` 溢出后结果未定义，无法可靠检测。因此程序先把三段求和拆成 `sum1`、`sum3`、`sum5`，全部升格为 `long long` 计算，再与 `INT_MAX` 比较。

在 `sum3` 与 `sum5` 里，必须在乘法发生之前就把第一个因子强转为 `long long`，让整串连乘都在 64 位下完成；否则几个 `int` 相乘会先在 32 位里截断溢出。相除时同理，先把分子 `s` 转为 `double` 再除以 `z`，避免整数除法直接丢弃小数部分。

| 样例输入 | `x`（一次和） | `y`（立方和） | `s = x + y` | `z`（五次和） | 输出 |
| --- | --- | --- | --- | --- | --- |
| `1 2 3` | $1$ | $9$ | $10$ | $276$ | `0.0362` |
| `2 3 4` | $3$ | $36$ | $39$ | $1300$ | `0.0300` |
| `65535 19 1` | $2147450880$ | $36100$ | $2147486980 > \text{INT\_MAX}$ | $1$ | `Overflow` |
| `1 200 300` | $1$ | $404010000$ | $404010001$ | 远超 $\text{INT\_MAX}$ | `Overflow` |

第三行是一组容易忽略的边界：`x` 与 `y` 各自都没超过 `INT_MAX`，但相加后的 `s` 越界了，正是靠把 `s > INT_MAX` 一并纳入判定才拦住错误。若 `p = 0`，分母 `z` 为 $0$ 且不触发溢出，浮点除零会输出 `inf` 或 `nan`。

主程序是把三个函数全部算完再统一检查；如果输入极大的 `p`，`sum5` 内部连 `long long` 也会在检查前溢出回绕。下方注释里的写法改成了「每累加一项就判一次 `> INT_MAX` 并立刻 `break`」，对大输入更稳妥。另外 `sum5` 中的 `int long long` 虽合法，习惯上直接写 `long long` 更清晰。

> **易错点**：强制类型转换必须写在乘法之前（如 `1LL * i * i * i`），只把最后的和声明成 `long long` 不能阻止中间 `int` 乘积先溢出；`s = x + y` 也要在 `long long` 中相加后再与 `INT_MAX` 比较，否则 `x`、`y` 各自合法但和越界时仍会出错。`p = 0` 时分母 `z` 为 0 且不触发溢出判断，浮点除法会输出 `inf` 或 `nan`，题目若限定 `p > 0` 才能直接相除。

> **理解关键**：有符号整数溢出是未定义行为，不能先算完再看结果是否溢出；提前把参与运算的值升为 `long long` 再与 `INT_MAX` 比较，把「是否溢出」变成可判定的数值条件，才是这题的核心。计算前先估上界（五项和约为 $p^5/5$），也能看出为什么需要 64 位中间量。

## C

<!-- homework-topic: 算数游戏 -->

> **题目**　**算数游戏**
>
> 用线性同余法生成随机数序列的公式为$r_k=(\mathrm{multiplier}\times r_{k-1}+\mathrm{increment})\bmod \mathrm{modulus}$,序列中的每个数$r_k$都可以由它的前一个数$r_{k-1}$计算出来。例如，如果有 $r_k=(25173\times r_{k-1}+13849)\bmod 65536$，则可以产生65536个各不相同的整型随机数。设计一个函数作为随机数生成器，生成1位或2位的随机数。利用这个随机数生成器，编写一个小学生学习四则运算的练习程序，要求：
>
> (1)可以进行难度选择,一级难度只用1位数(0-9),二级难度用2位数(10-99);
>
> (2)可以选择运算类型，包括加、减、乘、除等；
>
> (3)给出错误提示;
>
> (4)每次练习10道题，一题10分，可以统计成绩。
>
> 补充说明：
>
> (1)生成每道题都需要两个随机数，$r_k$的初始值$r_0=0$，按照公式$r_1=(25173\times 0+13849)\bmod 65536=13849$，$r_2=(25173\times 13849+13849)\bmod 65536=48742$……直到它是一个1位数或者2位数（根据难度要求），则用来作为运算数。接着继续生成另一个运算数。如果有多次练习也不需要把r重新置0，而是继续带入公式生成。
>
> (2)如果是减法，需要保证被减数大于减数；如果是除法，需要保证结果是整数。如果生成的两个随机数不符合要求，则重新按照(1)的方式在之前的r的基础上继续生成两个随机数，直到符合要求。
>
> (3) 样例输出可以参考下图，输出的语句可以复制样例输出，输入 Y 继续流程，输入 N 会直接进入下一轮，重新输出 Start Now? (Y or N)
>
> ```text
> Start now? (Y or N)
> Please enter difficulty (1 or 2):
> Input error, please re-enter!
> Please enter type of operation (+, -, *, /):
> Input error, please re-enter!
> 2+3=
> 5
> You're right, get 10 points.
> 8+4=
> 12
> You're right, get 10 points.
> 5+7=
> 12
> You're right, get 10 points.
> 9+6=
> 15
> You're right, get 10 points.
> 1+0=
> 1
> You're right, get 10 points.
> 2+3=
> 5
> You're right, get 10 points.
> 8+4=
> 12
> You're right, get 10 points.
> 5+7=
> 12
> You're right, get 10 points.
> 9+6=
> 15
> You're right, get 10 points.
> 1+0=
> 0
> answer incorrectly.
> Your grades are: 90
> ```
>
> **输入**
>
> 第一行是练习次数T，后续若干行分为T个部分，每个部分类似，都包含：Y/N，难度（1或2），运算符(+-*/)，10个习题答案，本题就不需要while(cin)了
>
> **输出**
>
> 相关提示和结果(每道题后和结果后面需要添加换行符)。难度和运算符如果是非法输入，要输出错误提示并支持重新输入。
>
> **样例输入**
>
> ```text
> 2
> Y
> 8
> 1
> k
> +
> 5
> 12
> 12
> 10
> 1
> 5
> 12
> 12
> 15
> 0
> N
> ```
>
> **样例输出**
>
> ```text
> Start now? (Y or N)
> Please enter difficulty (1 or 2):
> Input error, please re-enter!
> Please enter type of operation (+, -, *, /):
> Input error, please re-enter!
> 2+3=
> You're right, get 10 points.
> 8+4=
> You're right, get 10 points.
> 5+7=
> You're right, get 10 points.
> 9+6=
> answer incorrectly.
> 1+0=
> You're right, get 10 points.
> 2+3=
> You're right, get 10 points.
> 8+4=
> You're right, get 10 points.
> 5+7=
> You're right, get 10 points.
> 9+6=
> You're right, get 10 points.
> 1+0=
> answer incorrectly.
> Your grades are: 80
> Start now? (Y or N)
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    long long r = 0;
    int t;
    cin >> t;

    for (int k = 1; k <= t; k++) {
        char start, op;
        int difficulty;
        int a, b, answer, input;
        int score = 0;

        cout << "Start now? (Y or N)" << endl;
        cin >> start;

        if (start == 'N' || start == 'n') {
            continue;
        }

        cout << "Please enter difficulty (1 or 2):" << endl;
        cin >> difficulty;

        while (difficulty != 1 && difficulty != 2) {
            cout << "Input error, please re-enter!" << endl;
            cin >> difficulty;
        }

        cout << "Please enter type of operation (+, -, *, /):" << endl;
        cin >> op;

        while (op != '+' && op != '-' && op != '*' && op != '/') {
            cout << "Input error, please re-enter!" << endl;
            cin >> op;
        }

        for (int i = 1; i <= 10; i++) {
            while (true) {
                // 生成第一个符合难度的随机数
                do {
                    r = (25173 * r + 13849) % 65536;
                } while ((difficulty == 1 && r > 9) ||
                         (difficulty == 2 && r < 10) ||
                         (difficulty == 2 && r > 99));
                a = r;

                // 生成第二个符合难度的随机数
                do {
                    r = (25173 * r + 13849) % 65536;
                } while ((difficulty == 1 && r > 9) ||
                         (difficulty == 2 && r < 10) ||
                         (difficulty == 2 && r > 99));
                b = r;

                if (op == '+') {
                    answer = a + b;
                } else if (op == '-') {
                    if (a <= b) {
                        continue;
                    }
                    answer = a - b;
                } else if (op == '*') {
                    answer = a * b;
                } else {
                    if (b == 0 || a % b != 0) {
                        continue;
                    }
                    answer = a / b;
                }

                break;
            }

            cout << a << op << b << "=" << endl;
            cin >> input;

            if (input == answer) {
                cout << "You're right, get 10 points." << endl;
                score += 10;
            } else {
                cout << "answer incorrectly." << endl;
            }
        }

        cout << "Your grades are: " << score << endl;
    }

    return 0;
}
```

**解析**

程序把线性同余发生器的状态变量 `r` 放在所有循环之外，确保多道题和多轮练习共用同一条伪随机序列而不重置。每轮先校验是否开始（`N` 直接跳过本轮且不输出成绩），再通过两个 `while` 拦截非法的难度和运算符，最后出 10 道题。

![线性同余随机数与两层循环控制流](/images/cpp-oj11/oj11-c-lcg-loop.webp)

每道题内部嵌套了一层 `while (true)`，用来做「抽数 + 合法性拒收重抽」：先用两个 `do...while` 依次筛出落入指定位数区间的 `a` 与 `b`，再按运算符检验条件。

| 运算符 | 合法条件 | 拒收重抽条件 | `answer` |
| --- | --- | --- | --- |
| `+` | 无限制 | 无 | `a + b` |
| `-` | 被减数严格大于减数 | `a <= b` | `a - b` |
| `*` | 无限制 | 无 | `a * b` |
| `/` | 除数非零且整除 | `b == 0 \|\| a % b != 0` | `a / b` |

读懂控制流的关键是分清 `continue` 的归属：减法和除法分支里的 `continue` 属于内层的 `while (true)`，它会回到抽数起点重新生成本题的一对操作数，并不会跳过外层 10 题循环的当前题号。合法时执行 `break` 离开内层循环，再打印题目并判分。

> **易错点**：除法条件必须把 `b == 0` 写在 `a % b != 0` 前面，靠逻辑或短路挡住除零崩溃；一级难度允许操作数为 $0$，这一步绝不能省。

这个线性同余参数满足满周期条件（模数 $65536 = 2^{16}$、增量为奇数、乘数减 $1$ 是 $4$ 的倍数），因此单周期必然遍历 $0 \sim 65535$，筛选一定终止。不过一级难度单次命中 $0 \sim 9$ 的概率仅 $\dfrac{10}{65536}$，若再叠减法或整除筛选，递推次数会偏大；此外 `r` 使用 `long long` 承接中间乘积，避免接近 32 位上限的隐患。

## D

<!-- homework-topic: 勒让德多项式 -->

> **题目**　**勒让德多项式**
>
> 已知勒让德多项式为
>
> $p_n(x)=\begin{cases}1&n=0\\x&n=1\\((2n-1)p_{n-1}(x)-(n-1)p_{n-2}(x))/n&n>1\end{cases}$
>
> 编写程序，从键盘输入 x 和 n 的值，使用递归函数求 $p_n(x)$ 的值。
>
> 注意：测试数据有多组输入
>
> 提示：答案保留2位小数，需要 `#include<iomanip>`，可以参考代码：
>
> `cout << fixed << setprecision(2) << pn << endl;`
>
> **输入**
>
> x为float类型数，n为int类型数
>
> **输出**
>
> 计算结果为一个float类型数
>
> **样例输入**
>
> ```text
> 1.5 5
> 3.1 4
> ```
>
> **样例输出**
>
> ```text
> 2.14
> 5.37
> ```

**解答**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

float legendre(float x, int n) {
    if (n == 0) {
        return 1.0;    // 初始化为浮点数，加上小数点，下方同理
    } else if (n == 1) {
        return x;
    } else {
        return ((2.0 * n - 1.0) * legendre(x, n - 1) - (n - 1.0) * legendre(x, n - 2)) / n;
    }
}

int main() {
    float x;
    int n;

    while (cin >> x >> n) {
        float res;
        res = legendre(x, n);
        cout << fixed << setprecision(2) << res << endl;
    }
}
```

**解析**

程序把三项递推直接译成递归函数：`n == 0` 返回 `1.0`、`n == 1` 返回 `x` 作为两个递归出口，`n >= 2` 时调用自身求前两阶并按公式组合。系数写成 `2.0 * n - 1.0` 与 `n - 1.0`，确保整条表达式始终按浮点运算求值，避免整数除法截断。

![legendre(x, 5) 递归调用树与重复子问题](/images/cpp-oj11/oj11-d-legendre-recursion.webp)

像上图展示的那样，直接递归会反复展开同一阶子问题：算 $p(x, 5)$ 要调两次 $p(x, 3)$、三次 $p(x, 2)$，总调用次数达 15 次，且 $n$ 每增 $1$ 调用规模按指数级膨胀。题目数据阶数较小可以直接通过，若阶数较大则应改用记忆化或自底向上递推把时间降到 $O(n)$。

> **易错点**：原题与本程序递推式第一项都没有再额外乘以 $x$，这与数学教材中标准勒让德多项式 $\dfrac{(2n-1)x\,P_{n-1}(x)-(n-1)P_{n-2}(x)}{n}$ 不同。例如 $x = 2, n = 2$ 时，按本题公式算出 $\dfrac{3 \times 2 - 1}{2} = 2.50$，而标准定义得到 $5.50$；提交 OJ 时须以题面公式为准。另外递归出口只能写 `n == 0` 与 `n == 1`，写成 `n <= 1` 会让 `n = 1` 也返回 `1.0` 而不是 `x`；系数必须用 `2.0 * n - 1.0` 之类的浮点表达式，避免整数除法截断。

> **理解关键**：递归式 $p_n(x)$ 只依赖前两阶，但直接按定义递归会把同一阶反复展开（如图中 $p(x, 3)$ 被调用两次），调用次数随 $n$ 指数增长；把 `p[0] = 1.0`、`p[1] = x` 存进数组自底向上递推，每个阶只算一次，时间即可降到 $O(n)$。

## E

<!-- homework-topic: 猜数游戏 -->

> **题目**　**猜数游戏**
>
> 猜数游戏。玩家想好了一个1~1000的整数，由计算机来猜这个数。如果计算机猜出的数比玩家想的数大，则玩家输入1；如果计算机猜出的数比玩家想的数小，则玩家输入-1；这个过程一直进行到计算机猜中为止，玩家输入0。
>
> 提示：程序需要先输出一个猜测值然后才输入（0，1或者-1)。程序使用二分搜索来猜测，即每次都选择可能取值范围的中间值作为猜测数字，由于初始范围是1到1000，所以先输出500。如果猜测值500大于玩家所想的数字，则输入1，然后程序从[1,499]（闭区间）中继续二分搜索；如果如果猜测值500小于玩家所想的数字，则从[501,1000]（闭区间）中继续二分搜索。依次类推，直到猜中为止。样例的运行结果如下，假如你自己想的是125：
>
> ```text
> 请你想好一个 1～1000 之内的整数，别告诉我，让我来猜猜！
> 猜中了，请输入0；若猜的数小了， 请输入-1；若猜的数大了，请输入1
> 开始猜了……
> 是 500 吗？
> 1
> 是 250 吗？
> 1
> 是 125 吗？
> 0
> 我猜中啦！只猜了 3 次，很强吧！
> ```
>
> **输入**
>
> 用户输入的1或者-1或者0。不用考虑多组输入，也就是不用while（cin）
>
> **输出**
>
> 程序输出猜测的数字。
>
> **样例输入**
>
> ```text
> 1
> 1
> 0
> ```
>
> **样例输出**
>
> 截图右侧被截断，前两行按解答中的提示语补全。
>
> ```text
> 请你想好一个 1～1000 之内的整数，别告诉我，让我来猜猜！
> 猜中了，请输入0；若猜的数小了， 请输入-1；若猜的数大了，请输入1
> 开始猜了……
> 是 500 吗？
> 是 250 吗？
> 是 125 吗？
> 我猜中啦！只猜了 3 次，很强吧！
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int low = 1, high = 1000;
    int k;
    int count = 0;

    cout << "请你想好一个 1～1000 之内的整数，别告诉我，让我来猜猜！" << endl;
    cout << "猜中了，请输入0；若猜的数小了， 请输入-1；若猜的数大了，请输入1" << endl;
    cout << "开始猜了……" << endl;

    while (low <= high) {                 // 循环条件不好想！！！
        int guess = (low + high) / 2;     // 二分法，后面动态调整 low 和 high
        count++;
        cout << "是 " << guess << " 吗？" << endl;
        cin >> k;

        if (k == 1) {
            high = guess - 1;
            // continue; 没有必要加，因为该代码执行完后，循环内已经没有剩余代码需要执行
        } else if (k == -1) {
            low = guess + 1;
        } else if (k == 0) {
            cout << "我猜中啦！只猜了 " << count << " 次，很强吧！" << endl;
            break;                        // 猜对了立马退出循环
        }
    }
}
```

**解析**

程序维护闭区间 $[low, high]$ 表示目标数所有可能的位置，初始为 $[1, 1000]$。只要区间非空（`low <= high`），就猜中点 `guess`，依据玩家反馈淘汰掉不可能的一半并累记猜测次数 `count`。

![猜数游戏：二分查找区间收缩（目标 125）](/images/cpp-oj11/oj11-e-binary-search.webp)

每轮的区间更新必须严格跳过已经猜过的中点：猜大了改为 `high = guess - 1`，猜小了改为 `low = guess + 1`。若漏掉加一或减一，当区间缩成相邻两数时中点会卡在原地，造成重复猜测甚至死循环。

每次失败后候选区间至少砍半，最多 10 次必然命中（如目标 $2$ 猜 10 次、目标 $1$ 猜 9 次）。猜中后须立刻 `break` 结束循环；若玩家给出了自相矛盾的反馈，区间最终缩空（`low > high`）并静默退出。

> **易错点**：更新区间时必须跳过已经猜过的中点，猜大写 `high = guess - 1`、猜小写 `low = guess + 1`，漏掉 `±1` 会让相邻两数时反复猜同一个值而死循环；`guess` 要用 `(low + high) / 2` 在闭区间内取整。猜中后若忘记 `break` 会继续记录多余次数；反馈提示中的中英文空格、冒号和全角标点都属于输出内容，须逐字符与题面一致。

> **理解关键**：闭区间 $[low, high]$ 始终代表「目标所有可能取值」，每次比较后至少排除中点及一侧的一半，区间长度从 1000 起经过 $\lceil \log_2 1000 \rceil = 10$ 轮必然缩到空，所以 10 次足够。若未来上界接近 `INT_MAX`，中点应改成 `low + (high - low) / 2` 防止 `low + high` 溢出。

## F

<!-- homework-topic: 股票最优方案 -->

> **题目**　**股票最优方案**
>
> 假设现在你拥有一支股票一周的价格序列，第i天的股票价格位于序列的第i个位置，现在你只允许做一次交易，也就是说只能先买入再卖出股票（卖出的时间要晚于买入的时间）。请设计程序找出最佳交易时机使得获利最大化。输出最大的获利结果。如果没有可能获利，输出0。
>
> **输入**
>
> 第一行的数字表示有多少组测试数据，后续每一行表示一组测试数据，表示一周的价格序列，以空格隔开。
>
> **输出**
>
> 每行一个样例的结果,即最大的获利值。每组测试均需换行
>
> **样例输入**
>
> ```text
> 4
> 7 1 3 5 6 4 1
> 3 5 6 8 12 9 2
> 22 4 6 7 7 4 1
> 2 3 5 7 8 1 1
> ```
>
> **样例输出**
>
> ```text
> 5
> 9
> 3
> 6
> ```

**解答**

```cpp
#include <iostream>
#include <algorithm>    // 为了使用 max 函数
using namespace std;

int main() {
    int T;
    cin >> T;

    while (T--) {
        int price;
        unsigned int minprice = 999999999;    // 第一个输入的 price 必然被赋进 minprice
        int maxprofit = 0;                    // 如果没获利输出 0，重要思想：一旦获利就替换掉初始值

        for (int i = 1; i <= 7; i++) {
            cin >> price;                     // 一次 for 循环读取一个 price，实现读取一周中每一天价格
            if (price <= minprice) {
                minprice = price;             // 从左往右依次找比前一个数小的 price
            } else {
                int profit = price - minprice;
                maxprofit = max(maxprofit, profit);
            }
        }

        cout << maxprofit << endl;
    }
}
```

**解析**

题目只允许先买后卖一次，不必枚举所有买卖日期对。从第 1 天扫到第 7 天，随时记下此前见过的最低价 `minprice`；如果在第 $j$ 天卖出，能赚到的最大差价一定是当天价格减去此前最低价。

![股票单次买卖：一次扫描维护历史最低价](/images/cpp-oj11/oj11-f-stock-scan.webp)

只有当当天价格高于 `minprice` 时才会进入 `else` 算利润，所以 `minprice` 必然来自更早的日子，天然满足「先买后卖」。`maxprofit` 初值设为 $0$，单调下跌或七天同价时永远不进入盈利分支，直接输出 $0$，时间复杂度 $O(T)$、额外空间 $O(1)$。

> **易错点**：程序把 `minprice` 设成固定哨兵 `999999999` 且类型为 `unsigned int`。一旦七天价格全是 `1000000000`，第一天不会更新最低价，反而把差值 `1` 错算成利润；并且有符号 `int` 与无符号 `unsigned int` 混用比较也会触发隐式转换。更稳妥的写法是先读入第 1 天价格作为初始 `minprice`，再循环处理其余 6 天。

## G

<!-- homework-topic: 组合数 -->

> **题目**　**组合数**
>
> 给定求组合数公式为 $C_m^n=\frac{m!}{n!(m-n)!}$，编写程序，输入两个整数 m 和 n 的值，求 $C_m^n$ 的值。注意优化算法，降低溢出可能。
>
> 要求：主函数调用以下函数求组合数。
>
> `int Fabricate(int m, int n);` // 返回组合数的值
>
> 在 Fabricate 函数中内需调用 Multi 函数
>
> `int Multi(int m, int n);` // 返回 `m*(m-1)*...*n`
>
> 注意：测试数据有多组输入
>
> **输入**
>
> 两个整数
>
> **输出**
>
> Fabricate函数返回值
>
> **样例输入**
>
> ```text
> 15 12
> 15 3
> 12 6
> 5 4
> ```
>
> **样例输出**
>
> ```text
> 455
> 455
> 924
> 5
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

long long multi(int m, int n) {
    long long product = 1;
    for (n; n <= m; n++) {
        product *= (long long)n;
    }
    return product;
}

long long fabricate(int a, int b) {
    long long c, d;
    c = multi(a, (a - b + 1));
    d = multi(b, 1);
    return c / d;
}

int main() {
    int in1, in2;

    while (cin >> in1 >> in2) {
        if (in2 > (in1 - in2)) {
            in2 = in1 - in2;
        }
        int res;
        res = (int)fabricate(in1, in2);
        cout << res << endl;
    }
}

/*
#include <iostream>
using namespace std;

// 声明函数
int Fabricate(int m, int n);

int main() {
    int m, n;
    // 注意：题目要求有多组输入
    while (cin >> m >> n) {
        cout << Fabricate(m, n) << endl;
    }
    return 0;
}

// 计算组合数 C(m, n)
int Fabricate(int m, int n) {
    // 优化 1：利用对称性 C(m, n) = C(m, m - n)，让 n 尽可能小
    if (n > m - n) {
        n = m - n;
    }

    int result = 1;
    // 优化 2：边乘边除，防止中间结果溢出
    // 公式：C(m, n) = (m * (m - 1) * ... * (m - n + 1)) / n!
    // 我们循环 n 次，每次乘一个分子上的数，同时除以一个分母上的数
    for (int i = 1; i <= n; ++i) {
        result = result * (m - i + 1) / i;
    }
    return result;
}
*/
```

**解析**

直接按定义算三个阶乘极易溢出，程序做了两步化简：先在主函数利用对称性 $C_m^n = C_m^{m-n}$ 把较小的那一半赋给 `in2`，把连乘项数压缩到不超过 $\lfloor m / 2 \rfloor$；再把约去 $(m-n)!$ 后的分子乘积 $\prod_{k=m-n+1}^{m} k$ 与分母 $n!$ 分别交给 `multi` 计算，最后相除。

当 $n = 0$ 或 $n = m$ 时，对称变换后 `b` 变为 $0$，两次调用 `multi` 的循环条件一开始就不满足，均返回 $1$，结果为 $1$，边界自然成立。

| 写法 | 原理 | 以 $C_{33}^{16} = 1166803110$ 为例 |
| --- | --- | --- |
| 主程序（先乘后除） | 先算分子连乘，再整体除以 $n!$ | 分子高达 $2.44 \times 10^{22}$，超过 `long long` 上限溢出 |
| 注释版（边乘边除） | 第 $i$ 步先乘 $(m - i + 1)$ 再除以 $i$ | 中间值始终贴近最终答案，不提前溢出 |

边乘边除之所以每步都能整除，是因为前 $i-1$ 步已经得到整数 $C(m, i-1)$，再乘 $(m-i+1)$ 除以 $i$ 恰好等于 $C(m, i)$，仍是整数。

> **易错点**：主程序先算分子连乘再一次性除以 $n!$，连乘中间值会超过 `long long` 上限；应把除法放进循环，每步乘一个因子就立刻除以当前步数。对称变换 $C_m^n = C_m^{m-n}$ 要在计算前完成，否则连乘项数接近 $m$ 更容易溢出；另外主程序的函数名和返回类型是小写 `fabricate`/`multi`（返回 `long long`），与题面指定的 `int Fabricate(int, int)`、`int Multi(int, int)` 存在差异，若评测机单独调用指定函数名，提交前需按题面签名对齐。

> **理解关键**：直接用阶乘会同时放大分子和分母造成溢出；组合数递推 $C(m, i) = C(m, i-1)\cdot \dfrac{m-i+1}{i}$ 每一步都保持整数且结果单调增长到答案附近，因此中间值始终可控。

## H

<!-- homework-topic: 美素数 -->

> **题目**　**美素数**
>
> 小明对数的研究比较热爱，一谈到数，脑子里就涌现出好多数的问题，今天，小明想考考你对素数的认识。问题是这样的：一个十进制数，如果是素数，而且它的各位数字和也是素数，则称之为“美素数”，如29，本身是素数，而且2+9=11也是素数，所以它是美素数。给定一个区间，你能计算出这个区间内有多少个美素数吗？
>
> **输入**
>
> 第一行输入一个正整数T，表示总共有T组数据（T<=10000)。接下来共T行，每行输入两个整数L，R(1<=L<=R<=1000000），表示区间的左值和右值。
>
> **输出**
>
> 对于每组数据，先输出Case组数，然后输出区间内美素数的个数（包括端点值L,R）。每组数据占一行，具体输出格式参见样例。格式：Case（空格）#（组数）：空格（结果）换行。
>
> **样例输入**
>
> ```text
> 3
> 1 100
> 2 2
> 3 19
> ```
>
> **样例输出**
>
> ```text
> Case #1: 14
> Case #2: 1
> Case #3: 4
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

bool prime(int n) {
    if (n <= 1) {               // 注意排除 1 不是素数
        return 0;
    }
    for (int i = 2; i * i <= n; i++) {    // 注意 i 从 2 开始
        if (n % i == 0) {
            return 0;
        }
    }
    return 1;
}

int digitsum(int n) {
    int sum = 0;                // 注意 sum 要定义在 while 循环外部，不然第二次循环后 sum 清零
    while (n > 0) {
        int x;
        x = n % 10;
        n = n / 10;
        sum += x;
    }
    return sum;
}

int main() {
    int T;

    if (cin >> T) {
        for (int i = 1; i <= T; i++) {
            int L, R;
            cin >> L >> R;

            int count = 0;      // 从 0 开始加
            for (int k = L; k <= R; k++) {
                if (prime(k) == 1) {
                    int sum = digitsum(k);
                    if (prime(sum) == 1) {
                        count++;
                    }
                }
            }

            cout << "Case #" << i << ": " << count << endl;
        }
    }
}
```

**解析**

程序把「判素数」和「求数位和」拆成 `prime` 与 `digitsum` 两个辅助函数。枚举区间 $[L, R]$ 时先判 `k` 本身是否为素数，通过后再算它的数位和并再判一次素数；这样可以先挡掉绝大多数合数，少做不少拆位运算。

`prime` 必须先把 `n <= 1` 判假，否则 $1$ 在循环不执行时会直接落到末尾返回真；试除循环只需检查到 $\sqrt{n}$。`digitsum` 的累加器 `sum` 定义在 `while` 循环外，每组查询的计数器 `count` 则放在每组循环内清零，防止跨组污染。

以 $[1, 100]$ 为例，满足条件的 14 个美素数是 $2, 3, 5, 7, 11, 23, 29, 41, 43, 47, 61, 67, 83, 89$；$[2, 2]$ 输出 $1$，$[1, 1]$ 输出 $0$。

> **易错点**：`prime` 必须先排除 `n <= 1`，否则 1 会在试除循环一次也不执行后返回真；`digitsum` 的累加器 `sum` 必须在每组循环外清零、每组查询的 `count` 放在组内清零，二者放错位置会跨组污染；试除条件 `i * i <= n` 在 `n` 接近 `INT_MAX` 时可能溢出，应写成 `i <= n / i`。当前写法每组现查现算，单组复杂度 $O((R - L + 1)\sqrt{R})$，在题面最大规模（$T \le 10000$、区间长达 $10^6$）下会超时，需要预先筛出 $10^6$ 以内的素数并构造美素数前缀和数组，把每组查询降为 $O(1)$。

> **理解关键**：先判 `k` 是否为素数再算数位和并二次判素，可以先用最便宜的试除挡掉绝大多数合数；求数位和只需反复 `% 10`、`/ 10`，复杂度为 $O(\log k)$。区间查询能用前缀和降为 $O(1)$ 的前提是「美素数」只取决于 $k$ 本身，与查询区间无关。

## I

<!-- homework-topic: 寻找不同数字组合个数 -->

> **题目**　**寻找不同数字组合个数**
>
> 给定一个非负的整数n，计算从0到 $10^n$ 之间有多少个整数是由不同的数字组合成的。例如输入2，统计$0\le x<10^2$之间有多少个整数是由不同的数字组合成时，应去掉带有重复数字的整数11、22、33、44、55、66、77、88、99，最后返回结果为91。
>
> 注意：测试数据有多组输入
>
> **输入**
>
> 输入包含多个样例。每个样例占一行。每个样例输入非负整数n。
>
> **输出**
>
> 每行输出一个样例的结果。每组测试输出均需换行。
>
> **样例输入**
>
> ```text
> 1
> 2
> ```
>
> **样例输出**
>
> ```text
> 10
> 91
> ```

**解答**

```cpp
#include <iostream>                       // 容易被题目误导去用总数减有相同数字的数总数
using namespace std;

long long A(int m, int n) {               // 定义排列数
    long long product = 1;
    for (int i = m; i >= (m - n + 1); i--) {
        product *= i;
    }
    return product;
}

int main() {
    int n;

    while (cin >> n) {
        if (n >= 11) {
            cout << 0 << endl;
        } else if (n == 0) {
            cout << 1 << endl;
        } else if (n > 1 && n <= 10) {
            int res = 10;
            for (int i = 2; i <= n; i++) {
                res += (9 * A(9, (i - 1)));    // 首位不能为 0
            }
            cout << res << endl;
        } else if (n == 1) {
            cout << 10 << endl;
        }
    }
}
```

**解析**

与其反着去扣掉有重复数字的数，不如按位数直接计数。对于恰好 $i$ 位（$2 \le i \le 10$）的整数：最高位不能取 $0$，有 $9$ 种选法；剩下的 $i - 1$ 位从其余 $9$ 个未用过的数字（此时包含 $0$）里有序选取，方案数是排列数 $A_9^{i-1}$。

| 位数 $i$ | 各位互异的 $i$ 位数个数 | 累计结果（$0 \le x < 10^i$） |
| --- | --- | --- |
| $0$（仅 $x=0$） | $1$ | $1$ |
| $1$（$0 \sim 9$） | $10$ | $10$ |
| $2$ | $9 \times A_9^1 = 81$ | $91$ |
| $3$ | $9 \times A_9^2 = 648$ | $739$ |
| $\cdots$ | $\cdots$ | $\cdots$ |
| $10$ | $9 \times A_9^9 = 3265920$ | $8877691$ |

程序把 $n = 0$ 和 $n = 1$ 单独处理，对 $2 \le n \le 10$ 从一位数的 10 个开始逐位累加 `9 * A(9, i - 1)`，最大值 $8877691$ 远小于 `int` 上限，时间复杂度仅 $O(n^2)$。

> **易错点**：当 $n \ge 11$ 时，主程序直接输出 `0`，这与题意存在偏差。十进制虽然只有 10 个不同数字、不存在 11 位各位互异的整数，但区间 $[0, 10^n)$ 依然完整包含所有不超过 10 位的合法数，按定义答案应稳定在 `8877691` 而非归零。计数时最高位只能从 $1 \sim 9$ 中选，剩下 $i - 1$ 位才从其余 9 个数字（包含 0）里排列，把最高位也按 10 种算会多计所有含前导零的情况。

> **理解关键**：按位数分类而不是逐个数检查，是因为「各位数字互异」只限制每一位的选取：确定长度 $i$ 后，第一位 9 种、其后依次从剩余的 9、8、…… 个数字中选，共 $9 \times A_9^{i-1}$ 个，再对长度累加即可；$n \le 10$ 的答案不超过 $8877691$，远小于 `int` 上限。

同题的另一份源文件见 [第四次作业补充 E](/books/campus-cpp-programming/09-oj-homework-04-supplement/#zh-e)。

## J

<!-- homework-topic: 字典序 -->

> **题目**　**字典序**
>
> 字典序是给对应位置元素所属集合分别相同的各个有序多元组规定顺序的方法。对于数字的字典序排列，不同排列的先后关系是从左到右逐个比较对应的数字的先后来决定的。例如1235和12345，按字典序排序12345排列在1235之前。假设整数序列1、2、3、....n按字典序排序，现在给定非负整数n，在序列中找到第k个整数并输出其值。例如，n=13，k=2,那么对应的字典序为[1,10,11,12,13,2,3,4,5,6,7,8,9],第2个数字为10。因此输出10。
>
> 注意：测试数据有多组输入
>
> **输入**
>
> 输入包含多个样例。每组测试数据都只有一行，分别输入字典序长度n和要找的数字位置k。
>
> **输出**
>
> 每组数据结果输出一行，每组测试输出均需换行。
>
> **样例输入**
>
> ```text
> 18 5
> 22 7
> 30 13
> ```
>
> **样例输出**
>
> ```text
> 13
> 15
> 20
> ```

**解答**

```cpp
#include <iostream>
#include <algorithm>
using namespace std;

int getcount(int prefix, int n) {       // 计算前缀数字为 prefix 时，小于等于 n 的数有多少个
    int count = 0;
    int first = prefix;
    int last = prefix;

    while (first <= n) {
        count += min(n, last) - first + 1;
        first *= 10;
        last = last * 10 + 9;
    }

    return count;
}

int main() {
    int n, k;

    while (cin >> n >> k) {
        int prefix = 1;

        while (true) {
            int count = getcount(prefix, n);

            if (k <= count) {
                if (k == 1) {
                    cout << prefix << endl;
                    break;
                }
                prefix *= 10;
                k -= 1;
            } else {
                k -= count;
                prefix += 1;
            }
        }
    }
}

/*
#include <iostream>
#include <algorithm>

using namespace std;

// 计算以 prefix 为根的子树中，有多少个数字 <= n
long long getCount(long long prefix, long long n) {
    long long count = 0;
    long long first = prefix;
    long long last = prefix;

    while (first <= n) {
        // 当前层中实际包含的节点数，不能超过 n
        count += min(n, last) - first + 1;
        // 进入下一层
        first *= 10;
        last = last * 10 + 9;
    }
    return count;
}

int main() {
    long long n, k;

    // 循环读取多组测试数据
    while (cin >> n >> k) {
        long long prefix = 1;

        while (true) {
            long long count = getCount(prefix, n);

            if (k <= count) {
                // 第 k 个数在当前 prefix 的子树中
                // 如果正好是当前节点本身，直接输出
                if (k == 1) {
                    cout << prefix << endl;
                    break;
                }
                // 否则进入下一层
                prefix *= 10;
                k -= 1; // 减去当前节点占用的 1 个名额
            } else {
                // 第 k 个数不在当前子树，向右移动到下一个兄弟节点
                k -= count;
                prefix += 1;
            }
        }
    }

    return 0;
}
*/
```

**解析**

把 $1 \sim n$ 想象成一棵十叉前缀树：第一层是 $1 \sim 9$，每个节点往下长出 $0 \sim 9$ 十个孩子。字典序排列恰好就是这棵树的**先序遍历**。逐个数字往后数太慢，因此先算出以 `prefix` 为根的子树里不超过 $n$ 的节点总数 `count`，就能决定一次跳过整棵子树还是深入下一层。

![字典序第 k 个数：十叉前缀树子树跳跃](/images/cpp-oj11/oj11-j-lex-trie.webp)

`getcount` 按层累加节点数：第 0 层是 `[prefix, prefix]`，之后每深入一层左端点乘 10、右端点乘 10 加 9；只要左端点 `first <= n`，当前层落在 $n$ 以内的节点数就是 `min(n, last) - first + 1`。主循环从 `prefix = 1` 出发，根据 `k` 与 `count` 的大小二选一：

- 若 `k <= count`，说明目标就在当前子树内。如果 `k == 1`，根节点 `prefix` 本身就是答案；否则扣掉根节点占用的 1 个名额，令 `prefix *= 10` 下潜到最左孩子。
- 若 `k > count`，说明整棵子树都在答案之前，直接扣掉整棵子树的 `count`，令 `prefix += 1` 横跳到下一个兄弟节点。

每步要么向下走一层、要么在同一层向右最多走 9 步，总时间复杂度仅 $O((\log_{10} n)^2)$。

> **易错点**：主程序用 `int` 保存 `first` 和 `last`。当 $n$ 达到 $10^9$ 量级时，最后一次进入下一层执行 `first *= 10` 或 `last = last * 10 + 9` 会在循环判停前就发生 32 位溢出。注释版把相关变量统一升为 `long long` 即可彻底避开。另外程序默认输入合法（$1 \le k \le n$），若 $k$ 越界会陷入死循环；`k == 1` 时要直接返回当前根节点，不能继续下潜。

> **理解关键**：把 $1 \sim n$ 排成十叉前缀树后，字典序就是先序遍历，以某个前缀为根的子树在当前层及以下的所有节点是连续的；`getcount` 逐层用 `[first, last]` 与 $n$ 取交集得到子树大小，就能在 $k > count$ 时整棵跳过，而不需要逐个枚举，复杂度从 $O(n)$ 降到 $O((\log_{10} n)^2)$。

逐个求后继的入门写法见 [第四次作业补充 G](/books/campus-cpp-programming/09-oj-homework-04-supplement/#zh-g)。

## 总结

- **先估上界再运算**（B、G、I）：乘方、阶乘和高次求和要在乘法之前升到 `long long` 或边乘边除；组合数用对称性与逐步整除压低中间值，数字计数则按位数用排列数直接计算。
- **递归与二分要先定不变量**（D、E、J）：多分支递推注意重复子问题，可改记忆化或自底向上；二分维护闭区间并显式跳过中点，最多 10 次命中；十叉前缀树按子树大小整块跳跃。
- **随机模拟与数值边界**（A、C、F）：公式嵌套括号要与题面逐层对应，线性同余状态跨多道题保持连续，除法条件先判零，固定哨兵值不能小于合法数据上界。
- **素数筛选与逐组状态**（H）：先排除 $n \le 1$，数位和与计数变量在每组内清零；大规模区间查询应改用筛法加前缀和，而不是逐个数现算。

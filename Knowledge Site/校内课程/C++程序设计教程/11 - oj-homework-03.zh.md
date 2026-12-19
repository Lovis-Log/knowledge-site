---
slug: "11-oj-homework-03"
title: "第三次作业（函数、递推与搜索）"
summary: "函数、递推、组合数、搜索与字典序。"
updatedAt: "2026-12-17"
content_type: "reference"
group: "homework"
displayNumber: "06"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1IxOINXTMFDM_CtI5aqu5UYuMuAXhxbj8"
---

**来源**　课后作业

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
using namespace std;
#include <cmath>

inline double sh(double t) {
    return (exp(t)-exp(-t))/2;
}

int main() {
    double x;
    while(cin>>x) {
        double y;
        y=sh(1+sh(x))/(sh(2*x)+sh(3*x));
        cout<<y<<endl;
    }
}
```

**解析**

题目直接给出了函数式，输入 `x` 后逐组代入即可；没有跨组状态，所以把双曲正弦 `sh` 单独写成 `inline` 函数，主程序循环读入并计算。

**步骤**　`sh(t)` 按定义用 `(exp(t) - exp(-t)) / 2` 计算。`main` 用 `while (cin >> x)` 处理多组输入：先算 `sh(x)`，把 `1 + sh(x)` 作为分子的自变量传给 `sh`；分母是 `sh(2 * x) + sh(3 * x)`；最后 `cout << y` 按默认浮点格式输出（通常为 6 位有效数字）。

`inline` 只是建议编译器内联展开，不改变计算结果。

**边界**　`x = 0.5` 时程序输出约 `0.659523`。`x = 0` 时分子为 `sh(1) > 0`，分母 `sh(0) + sh(0) = 0`，输出 `inf`。

分母只在 `x = 0` 处为零：`sh` 是奇函数且严格递增，`sh(2x) + sh(3x) = 0` 等价于 `sh(2x) = sh(-3x)`，从而 `2x = -3x`，即 `x = 0`。

**易错点**　公式的括号和自变量不能拆错：分子是 `sh(1 + sh(x))`，不是 `sh(1) + sh(x)`；分母是 `sh(2*x) + sh(3*x)`，不是 `sh(2*x + 3*x)`。

浮点溢出的临界值比想象中低：`sh(x) ≈ e^x / 2`，`x = 8` 时 `1 + sh(8) ≈ 1491`，`exp(1491)` 已超过 `double` 上限，分子变为 `inf` 且分母仍有限，输出 `inf`；`x = 300` 时分母中的 `sh(900)` 也溢出，`inf / inf` 得到 `nan`；负数侧 `x = -8` 输出 `inf`，`x = -300` 输出 `nan`。

若题目要求固定小数位数，需要在 `cout` 上另行设置格式。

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
using namespace std;
#include <iomanip>
#include<climits>

long long sum1(int m) {       //防止在加的过程中溢出，直接定义long long
    long long sum=0;          //sum要定义在for循环之外，加法一定要初始化sum为0！！！
    for (int i=1;i<=m;i++) {
        sum+=(long long)i;
    }
        return sum;        //return放在for循环之外
}

long long sum3(int n) {
    long long sum=0;
    for(int i=1;i<=n;i++) {
        sum+=(long long)i*i*i;         //3个 int 相乘，结果还是 int，不会自动变成 long long。过程中可能溢出
    }
        return sum;
}

long long sum5(int p) {
     long long sum=0;
    for(int long long i=1;i<=p;i++) {
        sum+=(long long)i*i*i*i*i;
    }
        return sum;
}

int main() {
    int a,b,c;
    while(cin>>a>>b>>c) {
        long long x,y,z,s;
        double res;
        x=sum1(a);
        y=sum3(b);
        z=sum5(c);
        s=x+y;

        if (x>INT_MAX || y>INT_MAX || z>INT_MAX|| s>INT_MAX) {   //一次性枚举出所有溢出情况，使代码更简洁
            cout << "Overflow" << endl;
            continue;
        }
            res=(double)s/z;    //s and t都是int，会先做整数除法，所以需要做类型转换

        cout<<fixed<<setprecision(4)<<res<<endl;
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

公式由三个非负和式组成。代码把 `Σi`、`Σi³`、`Σi⁵` 分别封装成 `sum1`、`sum3`、`sum5`，用 `long long` 累加以尽量推迟溢出，最后再用 `INT_MAX` 判断结果是否超出 `int` 范围。

**步骤**　三个函数和主流程如下：

- `sum1(m)` 累加 `(long long)i`；`sum3(n)` 累加 `(long long)i * i * i`；`sum5(p)` 累加 `(long long)i * i * i * i * i`。先把 `i` 转成 `long long`，后面的乘法才会按 `long long` 计算。
- `main` 在 `while (cin >> a >> b >> c)` 中计算 `x = sum1(a)`、`y = sum3(b)`、`z = sum5(c)`、`s = x + y`。
- 如果 `x`、`y`、`z`、`s` 中任何一个大于 `INT_MAX`，输出 `Overflow` 并 `continue` 处理下一组。
- 否则用 `(double)s / z` 做浮点除法，再以 `fixed << setprecision(4)` 输出四位小数。

**边界**　`1 2 3`：`x = 1`，`y = 1 + 8 = 9`，`z = 1 + 32 + 243 = 276`，`10 / 276 ≈ 0.036231`，输出 `0.0362`。

`2 3 4`：`x = 3`，`y = 36`，`z = 1300`，输出 `0.0300`。`1 200 300`：`z = sum5(300)` 远大于 `INT_MAX`，输出 `Overflow`。

`65535 19 1`：`x = 2147450880`、`y = 36100`、`z = 1` 各自都不超过 `INT_MAX`，但 `s = 2147486980 > INT_MAX`，正是靠 `s > INT_MAX` 这一项才判出 `Overflow`。

`p = 0` 时 `z = 0`，不触发溢出判断，`(double)s / z` 输出 `inf`（若 `s` 也为 0，则 `0 / 0` 得到 `nan`）。

**易错点**　`(double)s / z` 的类型转换不能省，否则 `s / z` 会做整数除法，小数部分直接丢失。`long long` 也会溢出：代码在三个函数都算完才检查，若 `p` 很大导致 `sum5(p)` 超过 `long long` 上限，会在判断之前发生有符号溢出并回绕；由于每一项非负，可以在累加时就检查并提前返回 `Overflow`，检查某次乘法可用 `power > LLONG_MAX / i`。

`sum5` 中 `for (int long long i = 1; ...)` 与 `long long i` 等价，但类型说明符顺序不常见，写成 `long long i` 更清楚。

`while (cin >> ...)` 负责多组输入到文件结束。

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

        if (start == 'N' || start == 'n')
            continue;

        cout << "Please enter difficulty (1 or 2):" << endl;
        cin >> difficulty;

        while (difficulty != 1 && difficulty != 2) {
            cout << "Input error, please re-enter!" << endl;
            cin >> difficulty;
        }

        cout << "Please enter type of operation (+, -, *, /):" << endl;
        cin >> op;

        while (op != '+' && op != '-' &&
               op != '*' && op != '/') {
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
                }
                else if (op == '-') {
                    if (a <= b)
                        continue;

                    answer = a - b;
                }
                else if (op == '*') {
                    answer = a * b;
                }
                else {
                    if (b == 0 || a % b != 0)
                        continue;

                    answer = a / b;
                }

                break;
            }

            cout << a << op << b << "=" << endl;
            cin >> input;

            if (input == answer) {
                cout << "You're right, get 10 points." << endl;
                score += 10;
            }
            else {
                cout << "answer incorrectly." << endl;
            }
        }

        cout << "Your grades are: " << score << endl;
    }

    return 0;
}
```

**解析**

用线性同余公式产生伪随机数，按输入难度筛出操作数，并保证减法结果非负、除法整除且除数不为 0；随机状态 `r` 由所有题、所有轮共用，持续递推不重置。

**步骤**　流程如下：

- `r` 定义在所有循环之外，初值 0。每取一个操作数，先执行 `r = (25173 * r + 13849) % 65536`，再用 `do...while` 反复生成，直到 `r` 落在难度范围：难度 1 要求 `r <= 9`，难度 2 要求 `10 <= r <= 99`（代码用 `r < 10` 和 `r > 99` 排除范围外的值）。
- 每轮先输出 `Start now? (Y or N)` 并读入 `start`，若是 `N` 或 `n` 就 `continue` 跳过本轮；否则依次读入难度和运算符，不合法时输出 `Input error, please re-enter!` 并重新读入，直到合法。
- 共 10 题，每题先取 `a` 再取 `b`，然后按运算符检查合法性并计算 `answer`：

| 运算符 | 合法条件 | `answer` |
| --- | --- | --- |
| `+` | 无条件 | `a + b` |
| `-` | `a > b` | `a - b` |
| `*` | 无条件 | `a * b` |
| `/` | `b != 0 && a % b == 0` | `a / b` |

不满足合法性时执行 `continue`，回到 `while (true)` 开头重新抽取一对操作数；合法时 `break` 跳出该循环，输出 `a op b =`，读入作答，答对加 10 分，最后输出 `Your grades are: score`。

**边界**　输入轮数 `1`，随后依次输入 `Y`、难度 `1`、运算符 `+`，程序出 10 道一位数加法题，全对时最后输出 `Your grades are: 100`；输入 `N` 则跳过该轮且不输出成绩。

难度 1 时 0 是合法操作数；除法条件 `b == 0 || a % b != 0` 排除了除数为 0 的情况。这个发生器的参数满足满周期条件（模数 `65536 = 2^16`，增量 `13849` 为奇数，乘数减 1 能被 4 整除），一个周期恰好遍历 `0..65535`，所以筛选一定会结束；但难度 1 时单次抽到 `0..9` 的概率只有 `10 / 65536`，平均一个操作数要约 6554 次递推，若选 `-` 或 `/` 还要叠加合法配对比例，平均单题可达上亿次递推，会明显变慢。

**易错点**　`r` 不能放进每轮或每题的循环里重新置 0，否则随机序列会重复；每次必须先更新 `r` 再使用。多个 `continue` 位于 `while (true)` 内，执行后回到的是这个内层循环（重新抽同一题的操作数），而不是外层的 10 题循环，看清它属于哪一层很关键。

除法条件中 `b == 0 ||` 必须放在 `a % b` 前面，利用短路避免模 0 崩溃。`r` 用 `long long` 保存，`25173 * r + 13849` 最大约 `1.65×10^9`，仍在 `int` 范围内，但用 64 位更稳；难度 2 的 `a * b` 最大 `99 * 99 = 9801`，`int` 足够。

若在难度或运算符输入处读到非数字导致 `cin` 失败，重输循环可能无法继续，这是代码没有处理的边界。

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
using namespace std;
#include<iomanip>

float legendre(float x,int n) {
    if(n==0) {
        return 1.0;    //初始化为浮点数，加上小数点,下方同理
    } else if(n==1) {
        return x;
    } else {
        return ((2.0*n-1.0)*legendre(x,n-1)-(n-1.0)*legendre(x,n-2))/n;
    }
}

int main() {
    float x;
    int n;

    while(cin>>x>>n) {
        float res;
        res=legendre(x,n);
        cout<<fixed<<setprecision(2)<<res<<endl;
    }
}
```

**解析**

题目要求用递归计算勒让德多项式，代码直接把三项递推写成递归函数：`n == 0` 和 `n == 1` 作为递归基，`n >= 2` 时递归求前两阶再按公式组合。

**步骤**　`legendre(x, n)` 中：`n == 0` 返回 `1.0`；`n == 1` 返回 `x`；否则返回

`((2.0 * n - 1.0) * legendre(x, n - 1) - (n - 1.0) * legendre(x, n - 2)) / n`。

表达式里有 `2.0`、`n - 1.0` 等浮点量，`x` 是 `float`，乘除按浮点运算进行，不会做整数截断。`main` 用 `while (cin >> x >> n)` 处理多组，结果用 `fixed << setprecision(2)` 保留两位小数。

**边界**　`x = 2, n = 2`：代码计算 `(3 × 2 - 1 × 1) / 2 = 2.5`，输出 `2.50`；`x = 0.5, n = 2`：`(3 × 0.5 - 1) / 2 = 0.25`，输出 `0.25`。

`n = 0` 时输出 `1.00`；`n = 1` 时返回 `x`，如输入 `2 1` 输出 `2.00`。

**注意题面公式**　原图和程序的第一项都没有额外乘 $x$，这和标准勒让德多项式的递推式有区别。取 $x=2$、$n=2$，按本题得到 $\dfrac{3×2-1}{2}=2.5$，标准定义则得到 $\dfrac{3×2×2-1}{2}=5.5$。核对 OJ 样例时应以图中公式为准。

**重复计算**　求第 5 阶要用第 4 阶和第 3 阶，而第 4 阶又要用第 3 阶。同一阶被反复展开，阶数增大时，记录已经求出的值可以省去这些重复调用。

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
    int low=1,high=1000;
    int k;
    int count=0;
    cout<<"请你想好一个 1～1000 之内的整数，别告诉我，让我来猜猜！"<<endl;
    cout<<"猜中了，请输入0；若猜的数小了， 请输入-1；若猜的数大了，请输入1"<<endl;
    cout<<"开始猜了……"<<endl;
    while(low<=high) {                    //循环条件不好想！！！
        int guess=(low+high)/2;           //二分法，后面动态调整low and high
        count++;
        cout<<"是 "<<guess<<" 吗？"<<endl;
        cin>>k;
        if(k==1) {
            high=guess-1;
                                        //continue;没有必要加，因为该代码执行完后，循环内已经没有剩余代码需要执行
        } else if(k==-1) {
            low=guess+1;
        } else if(k==0) {
            cout<<"我猜中啦！只猜了 "<<count<<" 次，很强吧！"<<endl;
            break;            //猜对了立马退出循环
        }
    }
}
```

**解析**

在有序区间 `1..1000` 中猜数，用二分查找：每次猜当前区间的中点，根据玩家反馈丢掉不可能的一半，直到猜中。

**步骤**　`low = 1`、`high = 1000` 表示当前可能的范围，循环条件为 `while (low <= high)`。每轮取 `guess = (low + high) / 2`，`count++` 并输出 `是 guess 吗？`，然后读入玩家反馈 `k`：

| 输入 `k` | 含义 | 区间更新 |
| --- | --- | --- |
| `1` | 猜的数大了 | `high = guess - 1` |
| `-1` | 猜的数小了 | `low = guess + 1` |
| `0` | 猜中了 | 输出次数并 `break` |

循环开始前输出三行固定开场白，`count` 记录已经猜过的次数。

**边界**　心里数为 `125` 时：猜 `500`，输入 `1` 后 `high = 499`；猜 `250`，输入 `1` 后 `high = 249`；猜 `125`，输入 `0`，输出包含 `只猜了 3 次`。

区间长度从 1000 开始，每次失败后最多缩小为 500、250、125、62、31、15、7、3、1，所以最多 10 次必中；例如目标 `2` 要猜 10 次，目标 `1` 要 9 次。

**易错点**　反馈更新边界必须用 `guess - 1` 和 `guess + 1`，写成 `high = guess` 或 `low = guess` 会重复猜同一个数甚至死循环；猜中后要立即 `break`，否则循环会继续。

若玩家回答自相矛盾（例如目标为 1 却一直回答 `1` 表示猜大了），区间会变成 `low > high` 后直接结束，不会再输出猜中提示；若输入不是 `-1`、`0`、`1`，三个分支都不执行，`low`、`high` 不变，下一次会重复输出同一个猜测并让 `count` 增加。

`(low + high) / 2` 在 `low + high <= 2000` 时不会溢出；若把范围扩大到接近 `INT_MAX`，应写成 `low + (high - low) / 2`。

开场白和结果提示里的空格、全角标点是代码直接输出的固定字符，需要逐字符保持一致。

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
using namespace std;
#include <algorithm>         //为了使用max函数

int main() {
    int T;
    cin>>T;
    while(T--) {
        int price;
        unsigned int minprice=999999999;   //第一个输入的price必然被赋进minprice
        int maxprofit=0;                  //如果没获利输出0，重要思想：一旦获利就替换掉初始值
        for(int i=1;i<=7;i++) {
        cin>>price;                       //一次for循环读取一个price,实现读取一周中每一天价格
            if(price<=minprice) {
                minprice=price;           //从左往右一次找比前一个数小的price
            } else {
            int profit=price-minprice;
            maxprofit=max(maxprofit,profit);
            }
        }
        cout<<maxprofit<<endl;
    }
}
```

**解析**

只允许一次先买后卖，最大利润是 `max(p[j] - p[i])`（`i < j`）。从左到右扫描，维护此前出现过的最低价 `minprice`，当天价格减去它就是「以当天卖出」能得到的最大利润。

**步骤**　对每组 7 天数据：`minprice` 初值 `999999999`，`maxprofit` 初值 0。`for (int i = 1; i <= 7; i++)` 读入当天 `price`：若 `price <= minprice`，更新 `minprice = price`（把当天记为未来某天的买入候选）；否则计算 `profit = price - minprice`，并令 `maxprofit = max(maxprofit, profit)`。

只有 `price > minprice` 才会计算利润，所以 `minprice` 一定来自更早的日子，满足先买后卖。最后输出 `maxprofit`。

**边界**　`10 7 5 8 11 9 6`：最低价降到 5，第 5 天 `11 - 5 = 6`，输出 `6`；单调下跌 `7 6 5 4 3 2 1` 每天都不超过 `minprice`，`maxprofit` 保持 0；单调上涨 `1 2 3 4 5 6 7` 输出 `6`；七天价格都相等时输出 `0`。

**易错点**　`minprice` 用 `unsigned int` 哨兵 `999999999`：若七天价格都是 `1000000000`，第一天的 `price <= minprice` 不成立，程序会把 `price - 999999999 = 1` 当作利润，且 `minprice` 一直不更新，最终输出 `1` 而不是 `0`。

更稳妥的做法是先读第一天的价格作为初始最低价，再从第二天开始循环。`price` 是 `int`、`minprice` 是 `unsigned int`，比较和相减时会发生有符号到无符号的隐式转换；价格非负且小于哨兵时结果正常，但这是一种容易出错的混用。

`maxprofit` 初值 0 正好对应「没有获利机会输出 0」，不需要额外判断。时间 `O(7T)`，空间 `O(1)`。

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

long long multi(int m,int n) {
    long long product=1;
    for(n;n<=m;n++) {
        product*=(long long)n;
     }
    return product;
}

long long fabricate(int a,int b) {
    long long c,d;
    c=multi(a,(a-b+1));
    d=multi(b,1);
    return c/d;
}

int main() {
    int in1,in2;
    while(cin>>in1>>in2) {
        if(in2>(in1-in2)) {
            in2=in1-in2;
        }
        int res;
        res=(int)fabricate(in1,in2);
        cout<<res<<endl;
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
    // 优化1：利用对称性 C(m, n) = C(m, m-n)，让 n 尽可能小
    if (n > m - n) {
        n = m - n;
    }

    int result = 1;
    // 优化2：边乘边除，防止中间结果溢出
    // 公式：C(m, n) = (m * (m-1) * ... * (m-n+1)) / n!
    // 我们循环 n 次，每次乘一个分子上的数，同时除以一个分母上的数
    for (int i = 1; i <= n; ++i) {
        result = result * (m - i + 1) / i;
    }
    return result;
}
*/
```

**解析**

按阶乘公式计算组合数，先利用对称性 `C(m, n) = C(m, m - n)` 把 `n` 换小（保证 `n <= m - n`），再让两个函数分别算出分子乘积和 `n!`，相除得到结果。

**步骤**　`main` 在 `while (cin >> in1 >> in2)` 中先判断 `if (in2 > in1 - in2) in2 = in1 - in2;`，把参数换成对称位置中较小的那个，然后调用 `fabricate(in1, in2)` 并把返回值转成 `int` 输出。

`multi(m, n)` 从 `n` 连乘到 `m`（循环变量就是形参 `n`），所以：

- `multi(a, a - b + 1)` 计算 `a × (a - 1) × … × (a - b + 1) = a! / (a - b)!`；
- `multi(b, 1)` 计算 `b!`；
- `fabricate(a, b)` 返回两者之商 `a! / (b! (a - b)!)`。

例如 `5 2`：`multi(5, 4) = 20`、`multi(2, 1) = 2`，输出 `10`；`10 3`：`720 / 6 = 120`。

**边界**　`n = 0` 或 `m = n` 时，对称变换后 `b = 0`：`multi(m, m + 1)` 与 `multi(0, 1)` 的循环条件一开始就不成立，都返回 1，输出 `1`（`5 0`、`5 5` 都输出 1）。

输入不满足 `0 <= n <= m` 时（如 `n > m` 或负数），对称变换和乘法上下界会算出无意义的结果。

**易错点**　先把两个大乘积完整算出来再相除，分子非常容易超出 `long long`。例如 `C(33, 16) = 1166803110` 小于 `INT_MAX`，但分子 `33 × 32 × … × 18 ≈ 2.44 × 10^22` 已超过 `long long` 上限约 `9.22 × 10^18`，发生有符号溢出，此时不能依赖某一次运行的结果；`C(67, 33)` 连最终结果也超过 `long long`。

要避免中间溢出，可以边乘边除：每一步乘一个因子后立即除以对应的分母因子，保证每一步都是整数。`int res = (int)fabricate(...)` 还要求结果本身落在 `int` 范围内，否则转换会出错。

`for (n; n <= m; n++)` 直接修改形参 `n` 虽不影响实参，但可读性差；函数名与返回类型（小写 `fabricate`、`multi`，返回 `long long`）同题面要求的 `int Fabricate(int, int)`、`int Multi(int, int)` 不一致，提交时需按指定接口实现。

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
    if(n<=1) {             //注意排除1不是素数
        return 0;
    }
    for(int i=2;i*i<=n;i++) {    //注意i从2开始
        if(n%i==0) {
            return 0;
        }
    }
            return 1;

 }


int digitsum(int n) {
    int sum=0;           //注意sum要定义在while循环外部。不然第二次循环后sum清零
    while(n>0) {
        int x;
        x=n%10;
        n=n/10;
        sum+=x;
    }
    return sum;
}

int main() {
    int T;
    if(cin>>T) {
        for(int i=1;i<=T;i++) {
             int L,R;
             cin>>L>>R;
             int count=0;              //从0开始加
             for(int k=L;k<=R;k++) {
                if(prime(k)==1) {
                    int sum=digitsum(k);
                    if(prime(sum)==1) {
                        count++;
                    }
                 }
             }
             cout<<"Case #"<<i<<": "<<count<<endl;
        }
    }
}
```

**解析**

对区间内每个数先判断自身是否为素数，如果是再求各位数字之和并判断是否为素数；把 `prime(k)` 放在前面，能让大多数合数在第一步就被排除，省去数位和计算。

**步骤**　`prime(n)` 先返回 `n <= 1` 时的 `0`，再从 `i = 2` 试除到 `i * i <= n`，能整除返回 0，否则返回 1。`digitsum(n)` 的 `sum` 定义在 `while` 外并只清零一次，每次取 `n % 10` 累加、再 `n /= 10`，直到 `n` 为 0。

`main` 先读 `T`，对第 `i` 组读 `L, R`，`count` 每组清零，`for (int k = L; k <= R; k++)` 中若 `prime(k) == 1` 且 `prime(digitsum(k)) == 1` 就 `count++`，按 `Case #i: count` 输出。

**边界**　`1 100` 中有 14 个美素数：`2、3、5、7、11、23、29、41、43、47、61、67、83、89`，输出 `Case #1: 14`。`2 2` 中 2 是素数、数位和也是 2（素数），作为第一组时输出 `Case #1: 1`。

`1 1` 中 1 不是素数，输出 0；`0` 的数位和返回 0，`prime(0)` 返回假。`L > R` 时循环不执行，输出 `Case #i: 0`。

**易错点**　`prime` 的 `n <= 1` 不能漏，否则 1 会被判成素数；试除必须从 2 开始；`return 1` 要放在循环外。`digitsum` 的 `sum = 0` 若写进 `while` 里，每一轮都会清零，最后只剩一位数字。

`i * i <= n` 在 `n` 接近 `INT_MAX` 时可能溢出，写成 `i <= n / i` 更安全。每组查询时间是 `O((R - L + 1)√R)`，区间大、组数多时会偏慢；可以先按上限筛素数并预处理美素数的前缀和，把每组查询降到 `O(1)`。

`if (cin >> T)` 保证没有输入时不会继续执行。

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
#include <iostream>                       //容易被题目误导去用总数减有相同数字的数总数
using namespace std;

long long A(int m,int n) {                //定义排列数
    long long product=1;
    for(int i=m;i>=(m-n+1);i--) {
        product*=i;
    }
    return product;
}

int main() {
    int n;
    while(cin>>n) {
        if(n>=11) {
            cout<<0<<endl;
        } else if(n==0) {
            cout<<1<<endl;
        } else if(n>1&&n<=10) {
            int res=10;
            for(int i=2;i<=n;i++) {
                res+=(9*A(9,(i-1)));    //首位不能为0
             }
             cout<<res<<endl;
        } else if(n==1) {
                cout<<10<<endl;
        }
    }
}
```

**解析**

按位数直接构造各位数字互不相同的数：首位不选 0，后面每一位从还没用过的数字里选，乘法过程自动保证互异，不必枚举或做容斥。

**步骤**　`A(m, k)` 计算排列数 `m·(m - 1)·…·(m - k + 1)`，代码用循环 `for (int i = m; i >= m - n + 1; i--) product *= i;` 实现。

`main` 分四种情况：`n == 0` 输出 1（`[0, 1)` 中只有 0）；`n == 1` 输出 10；`2 <= n <= 10` 时 `res` 从 10（一位数）开始，对 `i = 2..n` 累加 `9 * A(9, i - 1)`（首位 9 种非零选择，其余 `i - 1` 位从剩下 9 个数字中有序选择）；`n >= 11` 直接输出 0。

按位数拆开，`n = 10` 的累计为：

$$
10 + 81 + 648 + 4536 + 27216 + 136080 + 544320 + 1632960 + 3265920 + 3265920 = 8877691.
$$

**边界**　`n = 2` 时 `10 + 9 × A(9, 1) = 10 + 81 = 91`；`n = 10` 输出 `8877691`；`n = 11` 时程序进入 `n >= 11` 分支输出 `0`，但 `[0, 10^11)` 中不超过 10 位的合法数仍然存在，十进制只有 10 个数字也不存在 11 位各位互异的数，按定义答案应停在 `8877691`。

负数不命中任何分支，不会输出。

**易错点**　`A(9, i - 1)` 的参数不要传错，若把 `i` 传进去会多乘一项；`n = 0` 和 `n = 1` 必须单独处理；`n >= 11` 直接输出 `0` 是逻辑缺陷，不能用来兜底 `A(9, 10)`（循环下界到 0，会把 0 乘进去）。

`long long` 用于排列数乘法，`res` 的最大值 `8877691` 仍在 `int` 范围内。复杂度只有 `O(n²)`，实际 `n ≤ 10`。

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
#include<iostream>
using namespace std;
#include<algorithm>

int getcount(int prefix,int n) {       //计算前缀数字为x时，小于等于n的数有多少个
    int count=0;
    int first=prefix;
    int last=prefix;
    while(first<=n) {
        count+=min(n,last)-first+1;;
        first*=10;
        last=last*10+9;
    }
    return count;
}

int main() {
    int n,k;
    while(cin>>n>>k){
        int prefix=1;
        while(true) {
            int count=getcount(prefix,n);
            if(k<=count) {
                if(k==1) {
                cout<<prefix<<endl;
                break;
                }
                prefix*=10;
                k-=1;
            } else{
                k-=count;
                prefix+=1;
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

把 `1..n` 看成十叉前缀树，按字典序的第 `k` 个数就是这棵树先序遍历的第 `k` 个节点。逐个数移动太慢时，先统计以 `prefix` 为根的子树节点数 `getcount`，整棵子树可以一次跳过。

**步骤**　`getcount(prefix, n)` 按层统计前缀子树：第 0 层区间是 `[prefix, prefix]`；下一层是 `[prefix*10, prefix*10 + 9]`；再下一层是 `[prefix*100, prefix*100 + 99]`……用 `first`、`last` 表示当前层两端，只要 `first <= n`，这一层的贡献是 `min(n, last) - first + 1`，然后 `first *= 10`、`last = last * 10 + 9` 进入下一层。

主程序从 `prefix = 1` 开始循环：

- 若 `k <= count`：目标在当前子树里。`k == 1` 就是根节点 `prefix`，输出并结束；否则扣掉根节点（`k -= 1`），下降到第一个孩子 `prefix *= 10`。
- 若 `k > count`：整棵子树跳过，`k -= count`，移动到下一个兄弟 `prefix += 1`。

**边界**　`n = 13, k = 2`：`getcount(1, 13) = 1 + (13 - 10 + 1) = 5`，`k = 2 > 1`，下降得 `prefix = 10, k = 1`；下一轮 `getcount(10, 13) = 1`，`k == 1`，输出 `10`。

`n = 13, k = 13` 输出 `9`；`n = 1, k = 1` 输出 `1`；`n = 9, k = 9` 输出 `9`。

**易错点**　`k` 必须满足 `1 <= k <= n`：`k = 0` 时 `k <= count` 且 `k != 1` 会不停下降，`k > n` 时会不停右移，最终 `prefix` 溢出并陷入死循环。

`first`、`last` 用 `int` 保存时，`n` 较大时下一层 `first *= 10` 或 `last * 10 + 9` 会在循环判断前就溢出（例如 `n = 10^9` 再进一层会到 `10^10`），应改用 `long long` 保存层级端点（代码下方注释里的版本已这样写）。

每个 `getcount` 最多循环十进制位数次，主循环每步下降或右移一次，总时间约为 `O((log n)²)` 且常数很小。逐个求后继的入门写法见 [第四次作业补充 G](/books/campus-cpp-programming/09-oj-homework-04-supplement/#zh-g)。

## 方法小结

- 先写清公式，再决定用 `int`、`long long` 还是 `double`；乘方和连乘要在运算前转类型。
- 需要判断溢出时，「先判后算」比「算完再比」可靠；上界比较可以写成 `a > MAX / b`。
- 递归题先分清递归基与递推式，再考虑是否记忆化；能写成迭代且不丢状态时，`O(1)` 额外空间更稳。
- 搜索与计数先想数据结构：区间折半是二分，前缀计数是十叉树，区间查询可以预处理成前缀和。

---
slug: "16-final-review-classroom"
title: "总复习（一）· 课堂习题"
summary: "14 道复习课习题与解析，覆盖求值顺序、循环、递归、函数指针和结构体数组。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "11"
tags: ["C++", "期末复习"]
sources: [{"kind": "article", "title": "复习课课堂习题原图", "url": "https://drive.google.com/drive/folders/16-3w7qEj5r1SGdoSHcNh79Rkm2MmeH2P"}]
---

14 道课堂习题按原图顺序编号。原图中的题 8 附有填空提示和运行结果，本篇其余答案为补充解答。补充内容统一放在引用块中。

## 题 1　`++x || ++y` 之后 y 的值

**题目**：执行下列语句后，y 的值是（　）。

```cpp
int x, y;
x = y = 2;
++x || ++y;
```

**选项**：A. 不确定　B. 0　C. 3　D. 2

> **补充解答**
>
> **答案：D（y 仍为 2）。**
>
> 逻辑或运算符 `||` 严格从左向右求值。先执行 `++x`，x 由 2 变为 3，非零即为真；此时整个或表达式已经确定为真，右侧发生短路，`++y` 不会被求值，因此 y 保持 2。
>
> 内建的 `||` 与 `&&` 均遵守这一短路规则。若误写成按位或 `++x | ++y`，两侧都会被求值，y 会变成 3，而且按位或两侧的求值先后没有规定。
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> int main() {
>     int x, y;
>     x = y = 2;
>     ++x || ++y;                     // 左操作数为真，右侧短路不求值
>     cout << x << " " << y << endl;  // 3 2
>     return 0;
> }
> ```

> **易错点**：把逻辑短路当成“编译器自由决定”。短路是 C++ 标准明确规定的求值顺序，结果完全确定，而非“不确定”。

## 题 2　连续赋值与后置自减

**题目**：设变量定义 `int x = 6, y, z;`，执行语句 `y = z = x--; y = x == z;` 后变量 y 的值是：

```cpp
int x = 6, y, z;
y = z = x--;    // 后置减：表达式值 6，x 变为 5
y = x == z;     // 5 == 6 为假，得 0 赋给 y
```

**选项**：A. 0　B. 1　C. 5　D. 6

> **补充解答**
>
> **答案：A（0）。**
>
> 赋值运算符从右向左结合，`y = z = x--` 等价于 `y = (z = x--)`。后置自减 `x--` 的表达式值是自减前的旧值 6，随后 x 才减为 5，因此第一句结束后 x = 5、y = 6、z = 6。
>
> 第二句 `y = x == z` 中，相等比较 `==` 的优先级高于赋值 `=`，先算 `5 == 6` 得 false，再转换为整数 0 存入 y。

> **易错点**：若把第一句改成前置 `--x`，则 y 与 z 都会得到 5，第二句 `5 == 5` 最终得 1；若把第二句误拆成 `(y = x) == z`，则会把 5 存入 y 并丢弃比较结果。

## 题 3　条件运算符的右结合

**题目**：`int a = 2014, b = 2013, c = 2012, d = 2011;` 则以下条件表达式的值为（　）。

```cpp
a < b ? a : c < d ? c : d
```

**选项**：A. 2011　B. 2012　C. 2013　D. 2014

> **补充解答**
>
> **答案：A（2011）。**
>
> 条件运算符 `?:` 具有右结合性，原式等价于 `a < b ? a : (c < d ? c : d)`。
>
> 外层先判断 `2014 < 2013` 为假，转入冒号右侧的子表达式；内层再判断 `2012 < 2011` 仍为假，最终取 d 的值 2011。

> **易错点**：若误按左结合拆成 `(a < b ? a : c) < d ? c : d`，会先得到 c = 2012，再算 `2012 < 2011` 为假而取 d。虽然结果碰巧也是 2011，但分组与求值路径都是错的。

## 题 4　do-while 与 switch 的叠加

**程序**：

```cpp
#include <iostream>
using namespace std;

void main() {
    int x = 5;

    do {
        switch (x % 2) {
            case 1: x--; break;
            case 0: x++; break;
        }
        x--;
        cout << x << " ";
    } while (x > 0);
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 3 1 -1
> ```
>
> 本题有两处叠加效果：每次进入循环时 x 都是奇数，先在 `case 1` 里减 1，跳出 `switch` 后又执行一次 `x--`，因此每轮净减 2；同时 `do-while` 先执行循环体再检查条件，第 3 轮把 x 减到 -1 后仍会先输出 `-1 `，随后判断 `-1 > 0` 为假才退出。
>
> | 轮次 | 进入时 x | `x % 2` | `switch` 后 | 再执行 `x--` | 输出 | `while (x > 0)` |
> | --- | --- | --- | --- | --- | --- | --- |
> | 1 | 5 | 1 | 4 | 3 | `3 ` | 真，继续 |
> | 2 | 3 | 1 | 2 | 1 | `1 ` | 真，继续 |
> | 3 | 1 | 1 | 0 | -1 | `-1 ` | 假，退出 |

![do-while 与 switch 叠加执行过程：三轮循环依次净减 2，第 3 轮先输出 -1 再退出](/images/cpp-review-rework/16-q04-dowhile-switch-trace.webp)

> **易错点**：常见失误有二，一是漏看 `switch` 后面还有一条 `x--`，二是误以为输出到 1 就停止、忽略 `do-while` 先输出后判定的特性。另外，若 x 为负数，C++ 中 `x % 2` 可能为 -1，既不匹配 `case 1` 也不匹配 `case 0`，本题在 x 变负前已退出，不会触发。`void main()` 属旧教材写法，用 g++ 或 clang++ 编译时应改为 `int main()` 并返回 0。

## 题 5　continue 与累加

**程序**：

```cpp
#include <iostream>
using namespace std;

void main() {
    int i, s;

    for (i = 1, s = 0; i < 20; i++) {
        if (i % 2 == 0 || i % 3 == 0) {
            continue;
        }
        cout << i << ' ';
        s += i;
    }

    cout << s << endl;
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 1 5 7 11 13 17 19 73
> ```
>
> 循环枚举 1 到 19 的整数，凡是能被 2 或 3 整除的数都通过 `continue` 跳过，不被打印也不参与累加。留下的数正好是与 6 互素的 7 个数：1、5、7、11、13、17、19，累加和为 $1 + 5 + 7 + 11 + 13 + 17 + 19 = 73$。
>
> 循环体内每次输出数字后只跟一个空格、没有换行，因此循环结束后的 `cout << s << endl;` 会紧接在 `19 ` 之后，整段结果都在同一行。

> **易错点**：容易漏掉 1（1 既不能被 2 整除也不能被 3 整除）、把循环条件 `i < 20` 误算进 21，或把最后的总和 73 误写成另起一行。

## 题 6　do-while 求各位数字之和

**程序**：

```cpp
#include <iostream>
using namespace std;

int sum(int n) {
    int c = 0;

    do {
        c += n % 10;
        n /= 10;
    } while (n);

    return c;
}

int main() {
    cout << sum(2013) << '\t' << sum(9876) << endl;
}
```

> **补充解答**
>
> **输出**（两数之间为一个制表符）：
>
> ```text
> 6	30
> ```
>
> `sum(n)` 每轮用 `n % 10` 取出当前个位并加到 c，再用 `n /= 10` 去掉个位，直到 n 变为 0 时退出循环。
>
> - `sum(2013)` 依次累加 $3 + 1 + 0 + 2 = 6$；
> - `sum(9876)` 依次累加 $6 + 7 + 8 + 9 = 30$。

> **关键结论**：传入 0 时 `do-while` 至少执行一次，计算 `0 % 10` 后返回 0，边界正确；但传入负数时 C++ 的取余带负号（例如 -5 会返回 -5），程序默认输入为非负整数。

## 题 7　递归输出二进制

**程序**：

```cpp
#include <iostream>
#include <cmath>
using namespace std;

void trans(int n) {
    if (n == 0 || n == 1) {
        cout << n;
    } else {
        trans(n / 2);
        cout << n % 2;
    }
}

int main() {
    trans(25);
    cout << endl;
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 11001
> ```
>
> 本题的核心是**先递归、后输出**。调用 `trans(25)` 时，函数不断把 `n / 2` 压入调用栈（25 → 12 → 6 → 3 → 1），把每一层的最低位余数 `n % 2` 暂缓输出；直到触及基准条件 `n == 1` 先打印最高位 1，随后逐层回溯打印剩余余数，正好按高位到低位拼出 $25 = (11001)_2$。
>
> 终止条件同时覆盖 `n == 0` 和 `n == 1`，既保证输入 0 时直接打印 0，也防止 1 继续整除 2 进入死递归。头文件 `<cmath>` 在本程序中未被使用。

![递归调用与回溯输出顺序：trans(25) 先逐层压栈拆解，再由深到浅回溯输出 11001](/images/cpp-review-rework/16-q07-trans25-recursion.webp)

> **易错点**：如果把 `else` 中的两句调换顺序（先 `cout << n % 2;` 再 `trans(n / 2);`），会在压栈阶段由低位到高位打印，得到反序的 `10011`。

## 题 8　哥德巴赫猜想（填空）

**题目**：以下程序验证哥德巴赫猜想：一个不小于 6 的偶数可以表示为两个素数之和，如 6=3+3，8=3+5，10=3+7。程序的一次运行结果如下，请在划线部分填入恰当的语句，使程序完整。

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int fun1(int n) {
    int i, mark = 1;

    if (n == 1 || n % 2 == 0) {
        mark = 0;
    }
    for (i = 3; i <= sqrt(n); i += 2) {
        if (n % i == 0) {
            ___(1)___;
        }
    }
    return mark;
}

void fun2(int m) {
    int i;

    for (i = 2; i <= m / 2; i++) {
        if (___(2)___) {         // 空2：i 与 m-i 都是素数
            cout << i << "+" << m - i << " ";
            return;
        }
    }
}

int main() {
    int x = 20;
    ___(3)___;                   // 空3：调用函数
    cout << endl;
    return 0;
}
```

**运行结果（原片批注）**：`3+17`

> **补充解答**
>
> **答案**：
>
> 1. `mark = 0`
> 2. `fun1(i) && fun1(m - i)`（写成 `fun1(i) == 1 && fun1(m - i) == 1` 同样正确）
> 3. `fun2(x)`
>
> `fun1` 采用标记法判断素数：先排除 1 和偶数，再从 3 开始按步长 2 试除到 $\sqrt{n}$；一旦发现因子就将标记置 0（空 1）。`fun2` 从 2 枚举到 $\lfloor m / 2 \rfloor$，找到第一对使 i 与 $m - i$ 同为素数的组合（空 2）立即输出并返回；当 m = 20 时，i = 2 对应的 18 不是素数，i = 3 对应 3 与 17 均为素数，输出 `3+17`。主函数只需调用 `fun2(x)`（空 3）。
>
> 原判素函数把偶数 2 也置成了 `mark = 0`，不过大于等于 6 的偶数若含 2 则另一半必为偶数，不影响 20 得到 `3+17`。下面的独立版本补齐了 2 与负数的边界检查，可直接运行：
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> bool fun1(int n) {
>     if (n < 2) {
>         return false;
>     }
>     if (n % 2 == 0) {
>         return n == 2;
>     }
>     // 试除到平方根，写作 n / i 可避免 i * i 溢出。
>     for (int i = 3; i <= n / i; i += 2) {
>         if (n % i == 0) {
>             return false;
>         }
>     }
>     return true;
> }
>
> // 拆成两个素数之和，只打印第一组解
> void fun2(int m) {
>     for (int i = 2; i <= m / 2; i++) {
>         if (fun1(i) && fun1(m - i)) {
>             cout << i << "+" << m - i << endl;
>             return;
>         }
>     }
>     cout << "no answer" << endl;
> }
>
> int main() {
>     int x = 20;
>     fun2(x);  // 输出 3+17
>     return 0;
> }
> ```

## 题 9　函数指针数组

**程序**：

```cpp
int fun1(int, int, int);
int fun2(int, int, int);
int fun3(int, int, int);

void main() {
    ___(1)___;                        // 对 function 的声明
    int x, y, z, i;

    cin >> x >> y >> z;
    function[0] = fun1;
    function[1] = fun2;
    function[2] = fun3;

    for (i = 0; i < 3; i++) {
        cout << "fun No." << i + 1 << execute(x, y, z, ___(2)___);
    }
}

float execute(___(3)___) {
    return ((*funp)(a, b, c));
}
```

> **补充解答**
>
> **答案**：
>
> 1. `int (*function[3])(int, int, int)`
> 2. `function[i]`
> 3. `int a, int b, int c, int (*funp)(int, int, int)`
>
> 空 1 需要声明一个长度为 3 的数组，其元素类型为“指向接收三个 `int` 并返回 `int` 的函数的指针”。按从内向外的优先级：`function[3]` 先结合成数组，外层的 `*` 表示元素是指针，最外层的 `int (...)(int, int, int)` 说明所指函数的签名。
>
> 循环中依次将 `function[i]` 作为第四个实参传给 `execute`（空 2）。`execute` 内部用到了变量 a、b、c 和函数指针 `funp`，因此空 3 必须同时补齐三个整型形参与函数指针形参。被调函数返回的 `int` 在 `execute` 返回时隐式转换为 `float`。
>
> 输出语句中 `+` 优先级高于 `<<`，先算 `i + 1`，会在 `fun No.1` 后紧挨着打印返回值，中间无分隔符。独立编译时还需使用 `int main()` 并在调用前声明 `execute`。下面的完整版本演示了三者的调用关系：
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> int fun1(int a, int b, int c) {
>     return a + b + c;
> }
>
> int fun2(int a, int b, int c) {
>     return a * b * c;
> }
>
> int fun3(int a, int b, int c) {
>     return a - b - c;
> }
>
> // 第四个形参：指向「三个 int 参数、返回 int」的函数
> float execute(int a, int b, int c, int (*funp)(int, int, int)) {
>     return (*funp)(a, b, c);  // int 结果隐式转成 float
> }
>
> int main() {
>     int (*function[3])(int, int, int);  // 空 1：函数指针数组
>     int x, y, z, i;
>
>     cin >> x >> y >> z;
>     function[0] = fun1;
>     function[1] = fun2;
>     function[2] = fun3;
>
>     for (i = 0; i < 3; i++) {
>         cout << "fun No." << i + 1 << execute(x, y, z, function[i]) << endl;  // 空 2
>     }
>     return 0;
> }
> ```

![函数指针数组与回调机制：function 数组保存三个函数入口地址并依次传给 execute 中的 funp](/images/cpp-review-rework/16-q09-func-ptr-array.webp)

> **易错点**：漏写括号写成 `int *function[3](int, int, int)` 会被解析成“返回 `int*` 的函数数组”，在 C++ 中不合法；写成 `int (*function)(int, int, int)` 则只是单个函数指针，不能下标访问。

> **理解关键**：声明函数指针数组时先看标识符 `function[3]`——它是数组，数组元素类型由 `*` 与 `(int, int, int)` 决定为“指向返回 `int` 的函数的指针”，最外层的 `int (...)` 给出返回类型。把函数名赋给数组元素时函数自动退化为入口地址，调用方只需把对应的 `function[i]` 作为函数指针参数传给 `execute`，在 `execute` 内用 `(*funp)(a, b, c)` 即可按需调用三个函数中的任意一个。

## 题 10　指针参数与指针引用

**程序**：

```cpp
#include <iostream>
using namespace std;

void func(int *, int *, int *&);

int main() {
    int a = 1, b = 2;
    int *p = &a, *q = &b;

    func(p, q, p);
    cout << "*p=" << *p << ", *q=" << *q << endl;
}

void func(int *t1, int *t2, int *&rt) {
    *t1 += 1;
    *t2 += 2;
    rt = t1;
    *rt += 3;
    cout << "*t1=" << *t1 << ", *t2=" << *t2 << ", *rt=" << *rt << endl;
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> *t1=5, *t2=4, *rt=5
> *p=5, *q=4
> ```
>
> 调用 `func(p, q, p)` 时，形参 `t1` 与 `t2` 是指针的值传递副本，各自保存 a、b 的地址；而 `rt` 的类型是 `int *&`（指针的引用），它就是 `main` 中指针变量 p 本身的别名。
>
> | 语句 | 指针指向 | 对象值变化 |
> | --- | --- | --- |
> | `*t1 += 1;` | t1 → a | a：1 → 2 |
> | `*t2 += 2;` | t2 → b | b：2 → 4 |
> | `rt = t1;` | p（即 rt）重新指向 a（指向不变） | a、b 不变 |
> | `*rt += 3;` | p（即 rt）→ a | a：2 → 5 |
>
> 函数结束时 t1、t2、rt 分别指向 a(5)、b(4)、a(5)；回到 `main` 后 p 仍指向 a、q 仍指向 b，输出 `*p=5, *q=4`。

![值传递指针与指针引用对比：t1、t2 为副本，rt 与 main 的 p 共用同一块指针内存](/images/cpp-review-rework/16-q10-ptr-vs-ptr-ref.webp)

> **易错点**：`rt = t1` 只改变指针指向，不修改被指对象的值。本题因为 `rt` 原本就指向 a，改用普通指针形参 `int *rt` 输出碰巧相同；只有当函数内把 `rt` 改指向 `t2`（即指向 b）时，`int *&` 才会同步改变 `main` 里 p 的指向，使后续 `*rt += 3` 和 `*p` 的结果出现实质区别。

## 题 11　递归求 pₙ(x)（填空）

**题目**：编写程序，从键盘输入 x 和 n 的值，使用递归函数求 $p_n(x)$ 的值。

$$
p_n(x)=\begin{cases}
1 & n=0\\
x & n=1\\
3p_{n-1}(x)-2p_{n-2}(x) & n>1
\end{cases}
$$

```cpp
#include <iostream>
using namespace std;

double p(double x, int n);

int main() {
    int n;
    double x;

    cout << "please input x and n:";
    cin >> x >> n;
    cout << "p(" << x << "," << n << ")=" << p(x, n) << endl;
}

double p(double x, int n) {
    double t1, t2;

    if (n == 0) {
        ___(1)___;
    } else if (n == 1) {
        ___(2)___;
    } else {
        ___(3)___;
        ___(4)___;
        return t1 - t2;
    }
}
```

> **补充解答**
>
> **答案**：
>
> 1. `return 1`
> 2. `return x`
> 3. `t1 = 3 * p(x, n - 1)`
> 4. `t2 = 2 * p(x, n - 2)`
>
> 前两个空直接对应分段公式的基准情形 $n = 0$ 与 $n = 1$。因为函数末尾已写死 `return t1 - t2;`，所以递推式里的系数 3 与 2 必须分别写进 `t1` 和 `t2` 的赋值语句中，而不能只写 `p(x, n - 1)`。

![二阶递推 p(x, 4) 的递归调用树：左支乘 3、右支乘 -2，重叠子问题 p(x, 2) 被重复计算](/images/cpp-review-rework/16-q11-pn-recursion-tree.webp)

> **关键结论**：该二阶递归存在大量重叠子问题，调用次数随 n 呈指数增长；实际计算较大的 n 时，只需用两个变量自底向上迭代保存前两项即可降到线性时间。此外，递推仅定义在非负整数上，传入负数会跳过 0 和 1 导致栈溢出，调用前应检查 `n >= 0`。

## 题 12　字符数组截断

**程序**：

```cpp
#include <iostream>
using namespace std;
#include "string.h"

void main() {
    int i, n;
    char s[101] = "abcdef!g";

    cout << "处理前： " << s << endl;
    n = strlen(s);
    for (i = n - 1; i >= 0; i--) {
        if (s[i] == '!') {
            break;
        }
    }
    s[i + 1] = '\0';
    cout << "处理后： " << s << endl;
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 处理前： abcdef!g
> 处理后： abcdef!
> ```
>
> `strlen(s)` 返回有效字符数 8（不含结尾的 `'\0'`）。循环从末尾下标 7 向左扫描，在 i = 6 处遇到 `'!'` 后立即 `break`，接着把 `s[7]` 改写为字符串结束符 `'\0'`。C 风格字符串输出遇到第一个 `'\0'` 即停止，于是 `'!'` 及其之前的 `abcdef!` 得以保留，后面的 `g` 被截掉。

![字符数组逆向扫描与截断过程：从末尾下标 7 向左找到下标 6 的感叹号后，在下标 7 写入字符串结束符](/images/cpp-review-rework/16-q12-char-array-truncate.webp)

> **关键结论**：边界情形值得留意——若串中根本没有 `'!'`，循环会一直减到 `i = -1` 才结束，随后的 `s[0] = '\0'` 会将整串清空；若需求是“找不到时保持原串”，必须加上 `if (i >= 0)` 保护。若 `'!'` 本就在末尾，`s[n]` 原先已是 `'\0'`，原串不变。另注：`#include "string.h"` 是 C 头文件旧写法，现代 C++ 推荐使用 `<cstring>`。

## 题 13　二维数组与指针下标

**程序**：

```cpp
#include <iostream>
using namespace std;

void main() {
    int x[3][3], i, j;

    for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
            *(*(x + i) + j) = i - j;
        }
    }
    for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
            cout << x[i][j] << " ";
        }
    }
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 0 -1 -2 1 0 -1 2 1 0
> ```
>
> `*(*(x + i) + j)` 与 `x[i][j]` 完全等价：`x + i` 的类型是指向整行的指针 `int (*)[3]`，加 i 跨越 i 行；解引用 `*(x + i)` 得到第 i 行数组并退化为该行首元素指针 `int *`；再加 j 移到第 j 列，最外层 `*` 取得元素本身。
>
> 按 `i - j` 赋值后，三行依次为 `0 -1 -2`、`1 0 -1`、`2 1 0`。因为两重输出循环里没有换行语句，9 个数字按行主序排成一行输出，每个数后带一个空格。

![二维数组行指针解引用 *(*(x + i) + j) 与行主序连续输出过程](/images/cpp-review-rework/16-q13-2d-array-ptr.webp)

> **易错点**：不要把 `x + i` 误解成前进 i 个 `int`（它每次跨过一整行 3 个 `int`），也不要把 `*(*(x + i) + j)` 误看成转置 `x[j][i]`，或脑补出每行末尾的换行符。

## 题 14　索引数组排序结构数组（填空）

**题目**：以下程序的功能是利用索引数组对结构数组以某一成员的 score 为关键字按升序排序。请将程序补充完整。

```cpp
#include <iostream>
using namespace std;

struct student {
    char name[10];
    unsigned int id;
    int score;
};

int main() {
    int i;
    const int N = 4;
    student classOne[N] = {
        {"Jack", 1002, 95}, {"Mary", 1001, 88},
        {"Leo", 1004, 77},  {"Frank", 1007, 67}
    };
    student *pa[N];
    student *temp;

    for (int j = 0; j < N; j++) {
        ___(1)___;
    }

    for (i = 1; i < N; i++) {           // 冒泡法排序
        for (int j = 0; j < N - i; j++) {
            if (___(2)___) {
                ___(3)___;
                ___(4)___;
                ___(5)___;
            }
        }
    }

    for (i = 0; i < N; i++) {
        cout << pa[i]->name << '\t' << pa[i]->id << '\t' << pa[i]->score << endl;
    }
}
```

> **补充解答**
>
> **答案**：
>
> 1. `pa[j] = &classOne[j]`
> 2. `pa[j]->score > pa[j + 1]->score`
> 3. `temp = pa[j]`
> 4. `pa[j] = pa[j + 1]`
> 5. `pa[j + 1] = temp`
>
> **输出**（各列之间为制表符）：
>
> ```text
> Frank	1007	67
> Leo	1004	77
> Mary	1001	88
> Jack	1002	95
> ```
>
> 索引排序的思路是“数据不动，指针动”。空 1 让指针数组 `pa` 的每一项指向 `classOne` 的对应结构体；冒泡排序时，空 2 通过箭头运算符比较相邻指针所指学生的成绩，前大后小则借助 `student *temp` 交换两个指针（空 3 至空 5）。排完后 `classOne` 在内存中的原始顺序仍为 Jack、Mary、Leo、Frank，而按 `pa[0..3]` 遍历已按成绩升序呈现。

![索引数组排序结构体过程：冒泡排序只交换指针数组 pa 元素的指向，原结构数组 classOne 物理位置不变](/images/cpp-review-rework/16-q14-index-array-sort.webp)

> **易错点**：交换对象必须是指针而非结构体，写成 `temp = classOne[j]` 会因类型不匹配报错；比较写成 `pa[j] > pa[j + 1]` 比的是内存地址而不是成绩；指针访问成员须用 `pa[j]->score` 或 `(*pa[j]).score`，漏掉解引用直接写 `pa[j].score` 会编译失败。

## 总结

- **表达式与循环**：拆解复合表达式时先按优先级与结合性分组，再检查短路和前后置自增的旧值/新值差异；跟踪循环时重点盯住 `do-while` 的后置判定以及 `break`、`continue` 跳过的语句。
- **递归**：先确定基准条件，再区分“先递归后处理（回溯生效，如二进制正序）”与“先处理后递归”；按固定 `return` 模板填空时注意保留递推系数。
- **指针与数组**：始终分清“指针本身的指向”和“所指对象的值”。二维数组名加偏移按整行步进，结构体索引排序通过交换指针避免搬运大对象，C 字符串截断必须检查目标字符不存在时的越界与清空风险。

---
slug: "19-final-review-exercise-4"
title: "总复习（一）· 习题 4（函数）"
summary: "37 道题，复习函数原型、重载、存储期、递归和多文件程序，附逐题解析。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "14"
tags: ["C++", "函数"]
sources: [{"kind": "article", "title": "习题 4 原题与参考答案", "url": "https://drive.google.com/file/d/1XuiLd24CciE0RFw6MHgBIgq278XPkepE/view?usp=drivesdk"}]
---

本篇复习函数声明、参数传递、重载、变量作用域、递归和多文件程序。逐题附参考答案和解析。原资料中的题面、答案与程序保持原样；后写的解析和边界说明放在引用块中。

## 一、选择题（17 题）

**答案速查**

| 题号 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | D | B | B | A | C | D | B | C | A | C | D | B | C | C | B | A | A |

### 1. 正确的函数原型
<!-- homework-topic: 正确的函数原型 -->

**原题**　以下正确的函数原型为（D）。

- A. `fun1( int x; int y );`
- B. `void fun1( x, y );`
- C. `void fun1( int x, y );`
- D. `void fun1( int, int );`

> **补充说明**
>
> **答案：D。** 函数原型必须指明返回类型、函数名和每个形参的类型，形参名可以省略，参数之间用逗号分隔。D 的写法规范完整。
>
> A 缺少返回类型且误用分号分隔参数；B 两个参数都缺少类型；C 的第二个参数 `y` 没有类型（函数形参表不能像变量声明那样共用一个 `int`）。

### 2. 函数调用语句
<!-- homework-topic: 函数调用语句 -->

**原题**　有函数原型 `int f2(int, int);`，以下正确的调用语句是（B）。

- A. `int a=fun2(1);`
- B. `cout<<fun2(3,4);`
- C. `int a=fun2(1)+fun(2);`
- D. `cout<<fun2(3+4);`

> **补充说明**
>
> **答案：B。** 原型要求传入两个 `int` 实参并返回一个 `int` 值。B 提供了两个实参 3 和 4，并把返回值送入 `cout`，实参个数与用法均匹配。
>
> A、D 只传了一个实参（`3 + 4` 算完仍是一个值 7）；C 的两个调用都只给了一个实参，且 `fun` 从未声明。

> **误区**：原题原型写作 `f2`，但四个选项全部写作 `fun2`，属于原资料排版笔误。按命题意图将选项中的 `fun2` 视为 `f2` 则选 B；若按字面直接编译，`fun2` 未声明也会报错。

### 3. 返回 `void` 的函数调用
<!-- homework-topic: 返回 void 的函数调用 -->

**原题**　有函数原型 `void fun3(double);`，以下正确的调用语句是（B）。

- A. `double a=fun3(0.15);`
- B. `fun3(0.34);`
- C. `double a=fun3(0.1)+f3(0.2);`
- D. `cout<<fun3(3.4);`

> **补充说明**
>
> **答案：B。** 返回类型为 `void` 的函数没有返回值，只能作为独立语句调用（如 B）。A 试图赋值、C 试图做加法（还调用了未声明的 `f3`）、D 试图输出，都会因使用 `void` 表达式而编译失败。

### 4. 正确的函数定义
<!-- homework-topic: 正确的函数定义 -->

**原题**　以下正确的函数定义是（A）。

- A. `int fun4(int a, int b) { return a+b; }`
- B. `void fun4(int a, int b) { return a+b; }`
- C. `int fun4(int a, int b) { fun4 = a+b; }`
- D. `void fun4(int a, int b){ fun4 = a+b; }`

> **补充说明**
>
> **答案：A。** A 声明返回 `int` 并用 `return a + b;` 返回整型结果，完全合法。B 声明返回 `void` 却返回了一个值；C、D 试图直接给函数名赋值（某些旧语言如 Pascal 的写法），在 C++ 中非法。

### 5. 正确的函数定义（无返回值）
<!-- homework-topic: 无返回值函数定义 -->

**原题**　以下正确的函数定义是（C）。

- A. `void fun5();{ cout<<"Call f5\n";}`
- B. `void fun5() { return f5;}`
- C. `void fun5() { cout<<"Call f5\n";}`
- D. `void fun5() { return 5;}`

> **补充说明**
>
> **答案：C。** C 的函数头后直接接函数体且不返回值，与 `void` 一致。A 在函数头后多写了一个分号，把函数头截断成了声明，后面的花括号成了全局作用域里的非法孤立语句块；B、D 在 `void` 函数里返回了值，均非法。

### 6. 正确的重载函数
<!-- homework-topic: 函数重载 -->

**原题**　以下正确的重载函数是（D）。

- A. `int fun(int,double); double fun(int, double);`
- B. `int fun(int, double); int fun(int, double);`
- C. `int fun(int=0); int fun(int);`
- D. `int fun(int, double); int fun(int, double, double);`

> **补充说明**
>
> **答案：D。** 函数重载要求同名函数的**形参列表**不同（个数、类型或类型顺序至少有一项不同），仅返回类型不同无法构成重载。D 的形参个数分别为 2 和 3，构成合法重载。
>
> A 仅返回类型不同，编译报错；B 是同一声明的重复；C 中默认实参不参与函数签名区分，两个声明指向同一个 `int fun(int)`，并非重载。

> **误区**：判断能否重载只看形参列表的个数、类型或顺序，与返回类型无关；给同一函数的不同声明分别写默认实参会导致重复指定默认值的编译错误。只靠 `const` 修饰形参本身（顶层 `const`）也不能构成重载。

### 7. 默认参数的定义
<!-- homework-topic: 默认参数的定义 -->

**原题**　下列函数参数默认值定义错误的是（B）。

- A. `Fun(int x,int y=1);`
- B. `Fun(int x=2,int y);`
- C. `Fun(int x=10);`
- D. `Fun(int x=f()); // 假定函数 f() 已经定义`

> **补充说明**
>
> **答案：B。** C++ 规定默认参数必须**从右向左连续设置**：一旦某个形参指定了默认值，它右边的所有形参都必须有默认值。B 中左侧 `x` 有默认值而右侧 `y` 没有，非法。D 说明默认实参不必是常量，调用已声明函数 `f()` 也是允许的（原题四项均省略了返回类型，考点集中在默认参数顺序）。

### 8. 函数定义与调用
<!-- homework-topic: 函数定义与调用 -->

**原题**　关于函数定义和调用的说法正确的是（C）。

- A. 函数能嵌套调用，也能嵌套定义
- B. 函数不能嵌套调用，也不能嵌套定义
- C. 函数能嵌套调用，但不能嵌套定义
- D. 函数不能嵌套调用，但能嵌套定义

> **补充说明**
>
> **答案：C。** C++ 中所有普通函数处于平级位置，不能在一个函数体内部再定义另一个普通函数（不能嵌套定义），但函数内部可以调用其他函数或自身（可以嵌套调用）。

### 9. 多个函数之间的关系
<!-- homework-topic: 多个函数之间的关系 -->

**原题**　在 C++ 中，一个项目可以包含多个函数，它们之间是（A）。

- A. 独立定义的
- B. 嵌套定义的
- C. 根据调用关系定义的
- D. 根据调用顺序定义的

> **补充说明**
>
> **答案：A。** 各个函数彼此独立定义，彼此之间的书写先后顺序不限——只要在调用点之前提供了函数原型声明，函数定义放在后面甚至放在其他 `.cpp` 文件中都能正常链接。

### 10. 项目中只能有一个的函数
<!-- homework-topic: 程序入口函数 -->

**原题**　一个项目中只能有一个的函数是（C）。

- A. 系统库函数
- B. 自定义函数
- C. 主函数
- D. 在其他文件中定义的函数

> **补充说明**
>
> **答案：C。** 每个可执行程序有且只有一个全局 `main` 函数作为程序入口，其余库函数、自定义函数和跨文件函数均可有任意多个。

### 11. 不正确的调用
<!-- homework-topic: 不正确的调用 -->

**原题**　一个项目中包含三个函数：`main`、`fa` 和 `fb`，它们之间不正确的调用是（D）。

- A. 在 `main` 函数中调用 `fb` 函数
- B. 在 `fa` 函数中调用 `fb` 函数
- C. 在 `fa` 函数中调用 `fa` 函数
- D. 在 `fb` 函数中调用 `main` 函数

> **补充说明**
>
> **答案：D。** C++ 标准明确禁止程序自行调用 `main` 函数（`main` 只能由运行时环境启动调用）。普通函数之间相互调用（A、B）和自身递归调用（C）都完全合法。

### 12. 函数调用的信息管理
<!-- homework-topic: 函数调用的信息管理 -->

**原题**　实现函数调用需要（B）进行信息管理。

- A. 队列
- B. 堆栈
- C. 数组
- D. 参数

> **补充说明**
>
> **答案：B。** 后调用的函数必须先返回（后进先出，LIFO），系统通过调用栈为每次函数调用分配栈帧，依次保存返回地址、实参和局部变量，返回时按相反顺序弹出恢复。

### 13. 递归调用的描述
<!-- homework-topic: 递归调用的描述 -->

**原题**　关于递归调用不正确的描述是（C）。

- A. 递归调用和嵌套调用都是通过堆栈管理实现的
- B. 函数直接或间接调用自己称为递归调用
- C. 递归终止条件必须为参数值等于 0
- D. 递归算法的问题规模必须是逐步缩小的

> **补充说明**
>
> **答案：C。** 递归基准条件只要能保证递归有限步停止即可，形式不限——例如 `n == 1`、区间为空 `low > high`、指针为 `nullptr` 或字符为 `'\0'`，并不要求必须等于 0。

### 14. 自动存储变量
<!-- homework-topic: 自动存储变量 -->

**原题**　自动存储变量是指（C）。

- A. 自动指定存储地址的变量
- B. 自动更新数据的变量
- C. 在程序块执行时生成，块结束时释放的变量
- D. 在项目执行时生成，项目结束时释放的变量

> **补充说明**
>
> **答案：C。** 函数或语句块内未加 `static` 修饰的普通局部变量具有自动存储期，进入所在块时在栈上创建，离开该块时自动销毁。D 描述的是静态存储期。

### 15. 函数中的静态变量
<!-- homework-topic: 函数中的静态变量 -->

**原题**　在函数中声明的静态变量（B）。

- A. 在函数体中可见，函数结束调用时释放
- B. 在函数体中可见，项目结束调用时释放
- C. 在项目中可见，函数结束调用时释放
- D. 在项目中可见，项目结束调用时释放

> **补充说明**
>
> **答案：B。** 下表对照第 14～16 题涉及的三类变量：
>
> | 变量类别 | 作用域（可见范围） | 存储期（生存周期） |
> | --- | --- | --- |
> | 自动局部变量 | 仅当前语句块 / 函数体 | 进块创建、出块释放 |
> | `static` 局部变量 | 仅当前函数体 | 首次执行时初始化，程序结束才释放 |
> | 全局变量（非 `static`） | 整个项目（他文件用 `extern`） | 程序启动创建、程序结束释放 |

### 16. 全局变量
<!-- homework-topic: 全局变量 -->

**原题**　全局变量指的是（A）的变量。

- A. 在项目所有文件可访问
- B. 当前文件的所有代码可访问
- C. 任何自动初始化为 0
- D. 具有文件作用域

> **补充说明**
>
> **答案：A。** 定义在所有函数之外且未用 `static` 限制链接性的全局变量具有外部链接，项目中的其他源文件可通过 `extern` 声明访问它。B、D 描述的是仅限当前编译单元的文件作用域（如 `static` 全局变量），缩小了范围。

### 17. 访问被局部变量遮蔽的全局变量
<!-- homework-topic: 访问同名全局变量 -->

**原题**　当局部变量与全局变量同名时，若要在局部块内访问全局变量，使用（A）运算符。

- A. `::`
- B. `:`
- C. `.`
- D. `->`

> **补充说明**
>
> **答案：A。** 一元作用域解析运算符 `::`（左侧不写类名或命名空间名）显式指代全局作用域，例如局部块内存在同名 `x` 时，`::x` 访问的是全局变量 `x`。

## 二、写出程序的运行结果（7 题）

> **补充说明**
>
> 本节各题的「输出」为原资料纸面运行结果的转录，保留原文；各题解析放在下方引用块中。

### 1. 局部变量与 `pow`
<!-- homework-topic: 局部变量与 pow -->

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int f(int);

int main() {
    int i;
    for (i = 0; i < 3; i++) {
        cout << f(i) << endl;
    }
}

int f(int a) {
    int b = 0, c = 1;
    b++;
    c++;
    return int(a + pow(double(b), 2) + c);
}
```

**输出：**

```text
3
4
5
```

> **补充说明**
>
> `f` 中的 b 和 c 都是普通局部变量（非 `static`），每次调用都会重新初始化为 0 和 1，自增后固定变成 b = 1、c = 2。因此函数返回值恒为 $a + 1^2 + 2 = a + 3$，当 i 依次取 0、1、2 时输出 3、4、5。

### 2. 默认参数
<!-- homework-topic: 默认参数 -->

```cpp
#include <iostream>
using namespace std;

void func(int a, int b, int c = 3, int d = 4);

int main() {
    func(10, 15, 20, 30);
    func(10, 11, 12);
    func(12, 12);
}

void func(int a, int b, int c, int d) {
    cout << a << '\t' << b << '\t' << c << '\t' << d << endl;
}
```

**输出（各项之间为制表符）：**

```text
10	15	20	30
10	11	12	4
12	12	3	4
```

> **补充说明**
>
> 实参按从左向右依次绑定形参，未提供的尾部形参自动采用原型声明中的默认值：
>
> | 调用语句 | a | b | c | d |
> | --- | --- | --- | --- | --- |
> | `func(10, 15, 20, 30)` | 10 | 15 | 20 | 30 |
> | `func(10, 11, 12)` | 10 | 11 | 12 | 4（默认） |
> | `func(12, 12)` | 12 | 12 | 3（默认） | 4（默认） |

> **误区**：实参只能从左向右依次匹配形参，不能跳过中间的参数去给后面的参数传值；默认参数必须从右向左连续定义，调用 `func(12)` 时 `c` 还能用默认值，而 `b` 若有默认值、`c` 没有就会非法。默认值一般只在函数原型中写一次，定义处重复写会报错。

### 3. 值传递与函数调用
<!-- homework-topic: 值传递与函数调用 -->

```cpp
#include <iostream>
using namespace std;

int f2(int, int);

int f1(int a, int b) {
    int c;
    a += a;
    b += b;
    c = f2(a + b, b + 1);
    return c;
}

int f2(int a, int b) {
    int c;
    c = b % 2;
    return a + c;
}

int main() {
    int a = 3, b = 4;
    cout << f1(a, b) << endl;
}
```

**输出：**

```text
15
```

> **补充说明**
>
> `f1` 与 `f2` 均采用值传递，各函数的形参 a、b 各自独立：
>
> 1. `main` 调用 `f1(3, 4)`；
> 2. `f1` 内执行 `a += a` 得 6、`b += b` 得 8，随后调用 `f2(6 + 8, 8 + 1)`，即 `f2(14, 9)`；
> 3. `f2` 计算 `c = 9 % 2 = 1`，返回 $14 + 1 = 15$，经 `f1` 原样返回给 `main` 输出。

### 4. 递归打印三角形
<!-- homework-topic: 递归打印三角形 -->

```cpp
#include <iostream>
using namespace std;

void print(int x, int y, char ch) {
    int i;
    if (x) {
        for (i = 0; i < y; i++) {
            cout << " ";
        }
        for (i = 0; i < 2 * x - 1; i++) {
            cout << ch;
        }
        cout << endl;
        print(x - 1, y + 1, ch);
    }
}

int main() {
    print(3, 0, '*');
}
```

**输出（注意后两行的前导空格）：**

```text
*****
 ***
  *
```

> **补充说明**
>
> 函数每次先打印当前行（y 个前导空格加上 $2x - 1$ 个字符），再递归调用 `print(x - 1, y + 1, ch)`。从 `(3, 0)` 出发，星号数量依次为 5、3、1，前导空格依次为 0、1、2，直到 `x == 0` 停止，形成居中对齐的倒三角形。

![递归打印倒三角形过程：print(3, 0, '*') 每层先输出当前行再令 x 减 1、y 加 1，至 x=0 终止](/images/cpp-review-rework/19-ii04-recursive-triangle.webp)

### 5. Hermite 多项式（递归）
<!-- homework-topic: Hermite 多项式（递归） -->

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

double Hermit(double x, int n);

int main() {
    int n = 3;
    double x = 2.0;
    cout << "Hermit(" << fixed << setprecision(1) << x << "," << n << ")=" << Hermit(x, n);
}

double Hermit(double x, int n) {
    if (n == 0) {
        return 1;
    } else if (n == 1) {
        return 2 * x;
    } else {
        return 2 * x * Hermit(x, n - 1) - 2 * (n - 1) * Hermit(x, n - 2);
    }
}
```

**输出：**

```text
Hermit(2.0,3)=40.0
```

> **补充说明**
>
> 函数实现 Hermite 多项式递推 $H_0(x) = 1$、$H_1(x) = 2x$、$H_n(x) = 2x H_{n-1}(x) - 2(n - 1) H_{n-2}(x)$。代入 $x = 2.0$：
>
> - $H_0(2.0) = 1$，$H_1(2.0) = 4.0$；
> - $H_2(2.0) = 4 \times 4 - 2 \times 1 = 14.0$；
> - $H_3(2.0) = 4 \times 14 - 4 \times 4 = 56 - 16 = 40.0$。
>
> 流操纵符 `fixed << setprecision(1)` 对后续所有浮点数持续有效，因此 `x` 和 `Hermit(x, n)` 都按 1 位小数打印（整型 `n` 不受影响）。

> **误区**：递推基准 `H_0 = 1`、`H_1 = 2x` 不能漏掉系数 2；`H_n` 的递推项是 `2 * x` 乘以前一项再减去 `2 * (n - 1)` 乘以前两项，符号和系数写错都会使后续整条链偏离。递归虽按定义实现，但 $H_n$ 会重复计算前面的项，阶数稍大时调用次数会指数增长。

![Hermite 多项式递归求值树：Hermit(2.0, 3) 展开计算 H2=14.0、H1=4.0 并回传合并得 40.0](/images/cpp-review-rework/19-ii05-hermite-tree.webp)

### 6. 递归求年龄
<!-- homework-topic: 递归求年龄 -->

```cpp
#include <iostream>
using namespace std;

int age(int n) {
    int f;
    if (n == 1) {
        f = 10;
    } else {
        f = age(n - 1) + 2;
    }
    return f;
}

int main() {
    cout << "age : " << age(5) << endl;
}
```

**输出：**

```text
age : 18
```

> **补充说明**
>
> 递推式为首项 $a_1 = 10$、公差为 2 的等差数列。`age(5)` 沿线性链向下展开至基准 `age(1) = 10`，回溯时连续加 4 次 2，得 $10 + 4 \times 2 = 18$。注意输出字符串 `"age : "` 中冒号左右各有一个空格。

### 7. 全局变量与静态局部变量
<!-- homework-topic: 全局变量与静态局部变量 -->

```cpp
#include <iostream>
using namespace std;

int sub(int, int);
int a = 1;

int main() {
    int m = 1, n = 2, f;

    f = sub(m, n);
    cout << a << '\t' << f << endl;

    f = sub(m, n);
    cout << a << '\t' << f << endl;
}

int sub(int c, int d) {
    static int m = 2, n = 5;
    cout << m << '\t' << n << '\t' << endl;
    a = ++a;
    c = m++;
    d = n++;
    return c + d;
}
```

**输出（各项之间为制表符）：**

```text
2	5
2	7
3	6
3	9
```

> **补充说明**
>
> 本题同时涉及三种存储区：全局变量 a（初值 1）、`sub` 内的静态局部变量 m 与 n（仅首次进入时初始化为 2 和 5，之后持久保留）、以及 `main` 中的局部变量 m 与 n（传入形参 c、d 后立刻被 `c = m++`、`d = n++` 覆盖，并未参与最终返回）。
>
> 第 1 次调用 `sub(1, 2)` 时，先输出静态 m = 2、n = 5；全局 a 增至 2；后置自增把旧值 2、5 分别赋给 c、d（静态 m、n 随之变为 3、6），返回 $2 + 5 = 7$，于是 `main` 输出 `2	7`。第 2 次调用沿用静态变量 3、6，先输出 `3	6`，全局 a 增至 3，返回 $3 + 6 = 9$，`main` 输出 `3	9`。

![全局变量与静态局部变量存储区分布及两次调用追踪过程](/images/cpp-review-rework/19-ii07-global-static-scope.webp)

> **理解关键**：虽然现代 C++（C++17 起）明确了赋值的求值顺序使 `a = ++a;` 结果确定，但在旧标准（C++98/11）中同一标量在无序点之间被两次修改曾属未定义行为，且可读性极差；自己写代码时应直接写成 `++a;`。

## 三、程序填空（3 题）

### 1. 递归求多项式
<!-- homework-topic: 递归求多项式 -->

**原题**　已知多项式

$$
p_n(x)=\begin{cases}
1, & n=0,\\
x, & n=1,\\
3p_{n-1}(x)-2p_{n-2}(x), & n>1.
\end{cases}
$$

编写程序，从键盘输入 `x` 和 `n`，使用递归函数求 $p_n(x)$。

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
        ____(1)____; // return 1;
    } else if (n == 1) {
        ____(2)____; // return x;
    } else {
        ____(3)____; // t1 = 3*p( x,n-1 );
        ____(4)____; // t2 = 2*p( x,n-2 );
        return t1 - t2;
    }
}
```

**答案：**

1. `return 1`
2. `return x`
3. `t1 = 3 * p(x, n - 1)`
4. `t2 = 2 * p(x, n - 2)`

> **补充说明**
>
> 本题与课堂习题 11 同源：空 (1)、(2) 对应 $n = 0$ 与 $n = 1$ 的递归基；因为最后一行固定为 `return t1 - t2;`，空 (3)、(4) 必须把系数 3 与 2 分别乘入 `t1` 和 `t2`（横线外已有分号，填语句主体即可；填带分号版本在考试中也常被接受，实际编译会多出一个无害空语句）。

> **误区**：若两个空只写 `t1 = p(x, n - 1)`、`t2 = p(x, n - 2)`，返回的 `t1 - t2` 就丢掉了递推系数 3 与 2；基准情形 `n == 0` 返回常量 1，`n == 1` 返回 `x`，两者的位置不能互换。

![二阶递推 p(x, 4) 的递归调用树：左支乘 3、右支乘 -2，展示基准终止与重叠子问题](/images/cpp-review-rework/16-q11-pn-recursion-tree.webp)

### 2. 验证哥德巴赫猜想
<!-- homework-topic: 验证哥德巴赫猜想 -->

**原题**　以下程序验证哥德巴赫猜想：一个不小于 6 的偶数可以表示为两个素数之和，如 $6=3+3$、$8=3+5$、$10=3+7$。程序的一次运行结果如下：

```text
3+17
```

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
            ____(1)____; // mark = 0
        }
    }
    return mark;
}

void fun2(int m) {
    int i;
    for (i = 2; i <= m / 2; i++) {
        if (____(2)____) { // fun1(i) && fun1(m - i)
            cout << i << "+" << m - i << " ";
            return;
        }
    }
}

int main() {
    int x = 20;
    ____(3)____; // fun2(x)
    cout << endl;
    return 0;
}
```

**答案：**

1. `mark = 0`
2. `fun1(i) && fun1(m - i)`
3. `fun2(x)`

> **补充说明**
>
> `fun1(n)` 先将 1 和偶数判为非素数，再用奇数从 3 试除到 $\sqrt{n}$，发现因子即把标记置 0（空 1）。`fun2(m)` 从 2 枚举到 $\lfloor m / 2 \rfloor$，检查 i 与 $m - i$ 是否同为素数（空 2），命中第一组解即输出并返回。`main` 中调用 `fun2(x)`（空 3），当 x = 20 时检验到 i = 3 命中 `3+17`。

> **误区**：原 `fun1` 存在两处边界瑕疵——`n % 2 == 0` 会把素数 2 误判为非素数，且传入 0 会返回 1。在本题不小于 6 的偶数拆分中，`i` 从 2 起步不会传入 0，且 2 加任何不小于 4 的偶数都不满足两素数之和，因此不影响 20 得出 `3+17`；但若把 `fun1` 复用到其他素数题，必须特判 `n == 2` 与 `n < 2`。

### 3. 整数反向输出
<!-- homework-topic: 整数反向输出 -->

**原题**　下列程序将输入的一个整数反向输出。部分运行结果如下：

```text
234567
765432
-345612
-216543
-12
-21
```

```cpp
#include <iostream>
#include <cmath>
using namespace std;

void fun1(int);

int main() {
    int i_num;
    while (cin >> i_num) {
        if (i_num < 0) ____(1)____; // cout << '-'
        fun1(____(2)____);          // abs(i_num)
        cout << endl;
    }
}

void fun1(int num) {
    cout << num % 10;
    if (num / 10 != 0) {
        fun1(____(3)____);          // num / 10
    }
}
```

**答案：**

1. `cout << '-'`
2. `abs(i_num)`
3. `num / 10`

> **补充说明**
>
> 负数先单独输出负号（空 1）并取绝对值 `abs(i_num)`（空 2），从而避免负数取余带负号的干扰。进入 `fun1` 后采用**先输出、后递归**的顺序：先打印当前最低位 `num % 10`，只要去掉个位后的商 `num / 10` 不为 0，就继续递归处理 `num / 10`（空 3）。这样边压栈边打印，自然按从低位到高位的逆序输出；输入 0 时也会先输出 0 再因 `0 / 10 == 0` 终止。

![先输出后递归实现整数反转过程：以 -3456 为例先输出负号，再依次边压栈边打印 6、5、4、3](/images/cpp-review-rework/19-iii03-reverse-int-recursion.webp)

> **误区**：补码下最小负数 `INT_MIN`（$-2^{31}$）的绝对值超出 32 位 `int` 上界，调用 `abs(INT_MIN)` 会溢出；常规考试输入不会落到该极端边界。

## 四、程序设计（10 题）

### 1. 双曲正弦函数求值
<!-- homework-topic: 双曲正弦函数求值 -->

**原题**　已知

$$
y=\frac{\operatorname{sh}(1+\operatorname{sh}x)}{\operatorname{sh}2x+\operatorname{sh}3x},
\qquad
\operatorname{sh}(t)=\frac{e^t-e^{-t}}{2}.
$$

编写程序，输入 `x` 的值，求 `y` 的值。`x`、`y` 都为双精度类型。

```text
样例输入：1.0
样例输出：0.318451
```

**参考程序：**

```cpp
#include <iostream>
#include <cmath>
using namespace std;

double sh(double x) {
    return (exp(x) - exp(-x)) / 2;
}

int main() {
    double x, y;
    while (cin >> x) {
        y = sh(1 + sh(x)) / (sh(2 * x) + sh(3 * x));
        cout << y << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 把公共子运算封装成 `sh(double x)`，主函数即可直接按数学公式嵌套调用，代码结构与原式一一对应。代入样例 $x = 1.0$：
>
> - $\operatorname{sh}(1) \approx 1.175201$，分子 $\operatorname{sh}(1 + \operatorname{sh}1) \approx 4.345184$；
> - 分母 $\operatorname{sh}(2) + \operatorname{sh}(3) \approx 3.626860 + 10.017875 = 13.644735$；
> - 商约为 `0.318451`（按 `cout` 默认 6 位有效数字输出，与样例一致；注意若输入 $x = 0$，分母为 0 会产生除零无穷大）。

### 2. 幂和之比与溢出判断
<!-- homework-topic: 幂和之比与溢出判断 -->

**原题**　输入 `m`、`n`、`p`，求

$$
s=\frac{1+2+\cdots+m+1^3+2^3+\cdots+n^3}{1^5+2^5+\cdots+p^5}.
$$

注意判断运算中的溢出。输出保留 4 位小数；若溢出，输出 `Overflow`。

```text
样例输入：
1 2 3
2 3 4
1 200 300
样例输出：
0.0362
0.0300
Overflow
```

**参考程序：**

```cpp
#include <iostream>
#include <cmath>
#include <iomanip>
using namespace std;

double f(long k, long num);

int main() {
    long m, n, p;
    double s, f1, f2, f3;

    while (cin >> m >> n >> p) {
        f1 = f(1, m);
        f2 = f(3, n);
        f3 = f(5, p);

        if (f1 && f2 && f3) {
            s = (f1 + f2) / f3;
            cout << fixed << setprecision(4) << s << endl;
        } else {
            cout << "Overflow" << endl;
        }
    }
    return 0;
}

double f(long k, long num) {
    long i;
    double sum = 0;

    for (i = 1; i <= num && sum < 2147483647; i++) {
        sum = sum + pow(double(i), double(k));
    }
    if (i <= num) {
        return 0; // 溢出时返回
    }
    return sum;
}
```

> **补充说明**
>
> 函数 `f(k, num)` 统一计算幂和 $\sum\limits_{i=1}^{\text{num}} i^k$。循环在累加和达到 `2147483647`（32 位有符号 `int` 上界 `INT_MAX`）时提前退出；若退出时仍有 `i <= num`（说明尚未加完），就返回 0 作为溢出哨兵。主函数只要发现三段和中任意一段为 0，即输出 `Overflow`。
>
> | 样例 `(m, n, p)` | `f1`（一次幂和） | `f2`（三次幂和） | `f3`（五次幂和） | 结果 |
> | --- | --- | --- | --- | --- |
> | `1 2 3` | $1$ | $1 + 8 = 9$ | $1 + 32 + 243 = 276$ | $\dfrac{10}{276} \approx 0.0362$ |
> | `2 3 4` | $3$ | $1 + 8 + 27 = 36$ | $276 + 1024 = 1300$ | $\dfrac{39}{1300} = 0.0300$ |
> | `1 200 300` | $1$ | 未超限 | 累加中途超 `INT_MAX`，返回 0 | `Overflow` |

> **理解关键**：这里的“溢出”是题目约定的 `INT_MAX` 阈值判断（并非 `double` 本身溢出）。若刚好在最后一项 `i == num` 累加后才超过 `INT_MAX`，循环结束时 `i == num + 1`，`if (i <= num)` 不会触发——这是该哨兵写法的一处细微边界。

### 3. 线性同余随机数与四则运算练习
<!-- homework-topic: 线性同余随机数与四则运算练习 -->

**原题**　用线性同余法生成随机数：

$$
r_k=(\text{multiplier}\times r_{k-1}+\text{increment})\bmod \text{modulus}.
$$

例如 $r_k=(25173r_{k-1}+13849)\bmod 65536$ 可以产生 65536 个各不相同的整型随机数。设计一个随机数生成器，生成 1 位或 2 位的随机数，并编写小学生四则运算练习程序：

1. 难度选择：一级只用 1 位数，二级用 2 位数；
2. 选择运算类型：加、减、乘、除；
3. 给出错误提示；
4. 统计成绩。

```text
样例输入：
Y 8 1 k + 5 12 12 10 1 5 12 12 15 0
样例输出：
Start now? (Y or N)
Please enter difficulty (1 or 2):
Input error, please re-enter!
Please enter difficulty (1 or 2):
Please enter the type of operation (+, -, *, /):
Input error, please re-enter!
Please enter the type of operation (+, -, *, /):
2+3=
You're right, get 10 points.
8+4=
You're right, get 10 points.
5+7=
You're right, get 10 points.
9+6=
answer incorrectly.
1+0=
You're right, get 10 points.
2+3=
You're right, get 10 points.
8+4=
You're right, get 10 points.
5+7=
You're right, get 10 points.
9+6=
You're right, get 10 points.
1+0=
answer incorrectly.
Your grades are: 80
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

int Rand(int, int);            // 生成指定范围的随机数

int main() {
    int w, i, r, t = 0;
    char op, answer;
    int a, b, d;

    while (1) {                // 练习开始
        cout << "Start now? (Y or N)\n";
        cin >> answer;
        if (answer == 'N' || answer == 'n') break;

        while (1) {
            cout << "Please enter difficulty (1 or 2):";
            cin >> w;
            if (w != 1 && w != 2) {
                cout << "Input error, please re-enter!" << endl;
            } else {
                break;
            }
        }

        while (1) {
            cout << "Please enter the type of operation (+, -, *, /):";
            cin >> op;
            if (op != '+' && op != '-' && op != '*' && op != '/') {
                cout << "Input error, please re-enter!" << endl;
            } else {
                break;
            }
        }

        // 出 10 道题，每题 10 分
        t = 0;
        for (i = 1; i <= 10; i++) {
            while (1) {
                if (w == 1) {
                    a = Rand(0, 10);
                    b = Rand(0, 10);
                } else if (w == 2) {
                    a = Rand(10, 100);
                    b = Rand(10, 100);
                }
                if (op == '-') {
                    if (a < b) continue;                  // 使被减数大于减数
                }
                if (op == '/') {
                    if (int(a / b) != (a / b)) continue;  // 只做结果为整数的除法
                }
                break;
            }

            cout << a << op << b << '=';
            cin >> d;

            switch (op) {
                case '+': r = a + b; break;
                case '-': r = a - b; break;
                case '*': r = a * b; break;
                case '/': r = a / b; break;
            }

            if (r == d) {
                cout << "You're right, get 10 points." << endl;
                t = t + 10;
            } else {
                cout << "answer incorrectly." << endl;
            }
        }

        cout << "Your grades are: " << t << endl;
    }
}

int Rand(int m, int n) {
    static int r;              // 静态变量保留上一个随机数
    do {
        r = (25173 * r + 13849) % 65536;
    } while (r < m || r >= n);
    return r;
}
```

> **补充说明**
>
> `Rand(m, n)` 借助静态局部变量 `r`（默认零初始化）保存上一次的同余状态，通过拒绝采样循环不断推进，直到生成落在左闭右开区间 $[m, n)$ 内的数。
>
> `main` 分三阶段组织交互：首先确认是否开始；随后用两个带重试的 `while (1)` 校验难度（1 或 2）与运算符（加减乘除），样例中的 `8` 和 `k` 各触发一次错误提示；最后连出 10 题，每答对一题加 10 分。样例中第 4 题与第 10 题答错，最终得 80 分。

> **误区**：原参考程序在除法分支存在两处真实 Bug（因样例只测了加法而未暴露）：
>
> 1. **整除过滤失效**：a 和 b 均为 `int`，`a / b` 本身已是整数除法，`int(a / b) != (a / b)` 恒为假，根本筛不掉不能整除的题目；正确写法应是 `if (a % b != 0) continue;`。
> 2. **除零风险**：一级难度 `Rand(0, 10)` 可能返回 0，若 `op == '/'` 且 `b == 0` 会直接触发除零崩溃，须先判断 `if (b == 0 || a % b != 0) continue;`。

### 4. 勒让德多项式
<!-- homework-topic: 勒让德多项式 -->

**原题**　勒让德多项式

$$
p_n(x)=\begin{cases}
1, & n=0,\\
x, & n=1,\\
\dfrac{(2n-1)p_{n-1}(x)-(n-1)p_{n-2}(x)}{n}, & n>1.
\end{cases}
$$

输入 `x`（`float`）和 `n`（`int`），用递归函数求 $p_n(x)$，输出保留 2 位小数。

```text
样例输入：
1.5 5
3.1 4
样例输出：
33.08
368.38
```

**参考程序：**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

double p(double x, int n);

int main() {
    int n;
    double x;

    while (cin >> x >> n) {
        cout << fixed << setprecision(2) << p(x, n) << endl;
    }
    return 0;
}

double p(double x, int n) {
    double t1, t2;
    if (n == 0) {
        return 1;
    } else if (n == 1) {
        return x;
    } else {
        t1 = (2 * n - 1) * p(x, n - 1);
        t2 = (n - 1) * p(x, n - 2);
        return (t1 - t2) / n;
    }
}
```

> **补充说明**
>
> 代码直接按三段递推式实现，因为 `t1` 与 `t2` 都是 `double`，末尾 `(t1 - t2) / n` 自动执行浮点除法而不会截断。以样例一 `x = 1.5, n = 5` 为例，逐阶递推值如下：
>
> | 阶数 n | $p_n(1.5)$ 的计算 | 约值 |
> | --- | --- | --- |
> | 0 | $1$ | `1.00` |
> | 1 | $1.5$ | `1.50` |
> | 2 | $\dfrac{3 \times 1.5 - 1 \times 1}{2}$ | `1.75` |
> | 3 | $\dfrac{5 \times 1.75 - 2 \times 1.5}{3}$ | `1.92` |
> | 4 | $\dfrac{7 \times 1.9167 - 3 \times 1.75}{4}$ | `2.04` |
> | 5 | $\dfrac{9 \times 2.0417 - 4 \times 1.9167}{5}$ | `2.14` |
>
> 按题面印出的公式 $\dfrac{(2n-1)p_{n-1}(x)-(n-1)p_{n-2}(x)}{n}$ 计算，`x = 1.5, n = 5` 得到的是 `2.14`（`x = 3.1, n = 4` 得到 `5.38`），而不是样例中的 `33.08` 与 `368.38`。原因在于标准勒让德多项式递推式在第一项里**乘了因子 $x$**：$p_n(x) = \dfrac{(2n-1)x\,p_{n-1}(x) - (n-1)p_{n-2}(x)}{n}$。代入含 $x$ 的标准公式时：$p_2(1.5) = 2.875$、$p_3(1.5) = 6.1875$、$p_4(1.5) = 14.0859$、$p_5(1.5) = 33.0820 \approx 33.08$，$p_4(3.1) = 368.3779 \approx 368.38$，与样例完全吻合。

> **关键结论**：原资料的题面公式与参考代码均**漏乘了一个因子 `x`**（`t1` 写成了 `(2 * n - 1) * p(x, n - 1)`，而标准勒让德多项式及题面样例 `33.08`、`368.38` 对应的是 `(2 * n - 1) * x * p(x, n - 1)`）。上文保持原参考代码不变；若要得到样例输出 `33.08` 与 `368.38`，必须把 `t1` 补成 `(2 * n - 1) * x * p(x, n - 1)`。

### 5. 猜数游戏
<!-- homework-topic: 猜数游戏 -->

**原题**　玩家想好一个 1～1000 之内的整数，由计算机来猜。如果计算机猜的数比玩家想的数大，玩家输入 1；如果猜的数比玩家想的数小，玩家输入 -1；猜中时输入 0。程序用二分搜索，每次取可能范围的中间值；初始范围 1～1000，所以先输出 500。

**参考程序：**

```cpp
#include <iostream>
using namespace std;

int guess(int k = 0);

int main() {
    int answer;

    // 首次猜测，输出 500
    cout << guess() << endl;

    while (true) {
        cin >> answer;
        if (answer == 0) {
            // 猜中了，结束循环
            break;
        }
        // 根据用户输入继续猜测并输出结果
        cout << guess(answer) << endl;
    }
    return 0;
}

int guess(int k) {
    static int min = 1;
    static int max = 1000;
    static int g = 500; // 初始猜测值

    switch (k) {
        case 0: // 首次调用，不改变范围
            break;
        case 1: // 猜测值太大，调整上限
            max = g - 1;
            break;
        case -1: // 猜测值太小，调整下限
            min = g + 1;
            break;
        default: // 无效输入
            return g;
    }

    // 计算新的猜测值（二分法）
    g = (min + max) / 2;
    return g;
}
```

> **补充说明**
>
> `guess` 通过三个 `static` 变量在多次调用间记住当前候选闭区间 `[min, max]` 与上一次猜测值 `g`。首次以默认参数 `guess()`（即 `k = 0`）调用，区间保持 `[1, 1000]`，返回中点 `500`；此后依据玩家反馈收窄右端（`max = g - 1`）或左端（`min = g + 1`），每次至少把区间缩小一半，最多 10 次即可锁定 1～1000 中的任意目标。非法反馈走 `default` 返回原值，不破坏区间。

> **误区**：区间端点更新必须用 `g - 1` 和 `g + 1` 跳过已经猜过的值，否则相邻两数时可能反复返回同一个数造成死循环；静态变量只在首次进入时初始化，若在函数内重新赋值 `min = 1` 会丢失上次的收缩状态。`k == 0` 表示第一次调用，不能用它判断“是否猜中”。

![静态变量驱动的二分猜数过程：以目标值 312 为例展示候选区间随反馈逐轮折半收缩](/images/cpp-review-rework/19-iv05-binary-search-guess.webp)

### 6. 股票一次交易的最大利润
<!-- homework-topic: 股票一次交易的最大利润 -->

**原题**　给出一周 7 天的股票价格序列，只允许做一次交易（先买入再卖出），求最大获利。输入包含多个样例，每个样例一行 7 个价格。

```text
样例输入：
4
7 1 3 5 6 4 1
3 5 6 8 12 9 2
22 4 6 7 7 4 1
2 3 5 7 8 1 1
样例输出：
5
9
3
6
```

**参考程序：**

```cpp
#include <iostream>
#include <stdio.h>
using namespace std;

int maxProfit(int prices[]) {
    int maxPro = 0;
    int minPrice = 9999999;

    for (int i = 0; i < 7; i++) {
        minPrice = minPrice > prices[i] ? prices[i] : minPrice;
        maxPro = maxPro > (prices[i] - minPrice) ? maxPro : (prices[i] - minPrice);
    }
    return maxPro;
}

int main() {
    int x[7];
    while (cin >> x[0] >> x[1] >> x[2] >> x[3] >> x[4] >> x[5] >> x[6]) {
        cout << maxProfit(x) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 交易必须先买后卖，因此在第 i 天卖出所能拿到的最高利润，等于当天价格减去“截至第 i 天的历史最低价”。函数仅需一次线性扫描，同步维护 `minPrice` 与 `maxPro`，即可在 $O(n)$ 时间求得最优解。四组样例的最优买卖点分别为 `1→6`（利 5）、`3→12`（利 9）、`4→7`（利 3）和 `2→8`（利 6）。

![一次买卖股票最大利润单遍扫描过程：以样例 7, 1, 3, 5, 6, 4, 1 展示 minPrice 与 maxPro 的同步更新](/images/cpp-review-rework/19-iv06-stock-max-profit.webp)

> **误区**：样例首行的 `4` 表示共有 4 组测试数据，但参考程序没有先读组数 `N`，而是直接每读 7 个整数算一组。若把样例全文照抄喂给参考程序，首行 `4` 会被当成第一组第 1 天股价导致后续全部错位（输出 5、11、20、7）；按题面应先读 `int N; cin >> N;` 再循环 `N` 次。另注：若股价持续下跌，`maxPro` 保持 0（不交易）。

### 7. 组合数（多文件）
<!-- homework-topic: 组合数（多文件） -->

**原题**　组合数公式

$$
C_m^n=\frac{m!}{n!(m-n)!}.
$$

编写程序，输入 `m`、`n`，求 $C_m^n$，注意优化算法、降低溢出可能。要求主函数调用 `int Fabricate(int m, int n);` 求组合数，`Fabricate` 内调用 `int Multi(int m, int n);`（返回 $m\times(m-1)\times\cdots\times n$）。程序由 4 个文件组成：头文件存放函数原型，另外三个 `.cpp` 文件分别定义 `main`、`Fabricate`、`Multi`。

```text
样例输入：
15 12
15 3
12 6
5 4
样例输出：
455
455
924
5
```

**参考程序：**

```cpp
// Fabricate.h
#ifndef FABRICATE_H
#define FABRICATE_H

int Fabricate(int m, int n);
int Multi(int m, int n);

#endif
```

```cpp
// main.cpp
#include <iostream>
#include "Fabricate.h"
using namespace std;

int main() {
    int m, n;
    cout << "input m and n:";
    cin >> m >> n;
    cout << "Fabricate(" << m << "," << n << ")=" << Fabricate(m, n) << endl;
    return 0;
}
```

```cpp
// Fabricate.cpp
#include "Fabricate.h"

int Fabricate(int m, int n) {
    return Multi(m, m - n + 1) / Multi(n, 1);
}
```

```cpp
// Multi.cpp
int Multi(int m, int n) {
    int i, t = 1;
    for (i = n; i <= m; i++) {
        t = t * i;
    }
    return t;
}
```

> **补充说明**
>
> 多文件项目的标准拆分方式是“头文件放声明，源文件放定义”。`Fabricate.h` 用 `#ifndef / #define / #endif` 防止重复包含，`main.cpp` 与 `Fabricate.cpp` 各自 `#include "Fabricate.h"` 以获知函数签名，编译后由链接器把三个目标文件合并。
>
> 算法上，`Fabricate(m, n)` 化简掉了 $(m - n)!$，用 $\dfrac{m(m - 1)\cdots(m - n + 1)}{n!}$ 计算组合数。

![组合数多文件编译链接结构与中间溢出优化对比：展示四文件包含链接及 C(15, 12)=C(15, 3) 的防溢出效果](/images/cpp-review-rework/19-iv07-multifile-comb.webp)

> **关键结论**：原参考代码对第一组样例 `15 12` 实际会**溢出出错**——它先算分子 $\dfrac{15!}{3!} = 217\,945\,728\,000$，远超 32 位 `int` 上界 `2,147,483,647`，触发有符号整数溢出。利用对称性 $C_m^n = C_m^{m - n}$，在 `Fabricate` 开头令 `n = (n > m - n) ? (m - n) : n;` 后，`15 12` 立即可转化为 $\dfrac{15 \times 14 \times 13}{3 \times 2 \times 1} = 455$；面对更大规模输入还可进一步采用 `long long` 或“边乘边除”策略。

### 8. 美素数
<!-- homework-topic: 美素数 -->

**原题**　一个十进制数，如果它本身是素数，而且它的各位数字之和也是素数，则称为“美素数”。例如 29 是素数，2+9=11 也是素数，所以 29 是美素数。给定区间 $[L,R]$，统计其中的美素数个数。第一行输入 $T$（$T\le10000$），接下来 $T$ 行每行 $L,R$（$1\le L\le R\le1000000$）。输出 `Case #组数: 结果`。

```text
样例输入：
3
1 100
2 2
3 19
样例输出：
Case #1: 14
Case #2: 1
Case #3: 4
```

**参考程序：**

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int prime(int x) {
    if (x == 1) return 0;
    int i, k = sqrt((double)x);
    for (i = 2; i <= k; i++) {
        if (x % i == 0) return 0;
    }
    return 1;
}

int b_prime(int x) {
    int y = 0;
    if (!prime(x)) return 0;
    while (x) {
        y += (x % 10);
        x /= 10;
    }
    if (!prime(y)) return 0;
    return 1;
}

int main() {
    int T, L, R, s, i, t;
    cin >> T;
    t = T;

    while (T--) {
        s = 0;
        cin >> L >> R;
        for (i = L; i <= R; i++) {
            if (b_prime(i)) s++;
        }
        cout << "Case #" << t - T << ": " << s << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 程序分两层抽象：`prime(x)` 试除到 $\lfloor\sqrt{x}\rfloor$ 判素；`b_prime(x)` 先检验 `x` 本身是否素数（若否立即短路返回），再拆解各位求和 `y` 并复检 `prime(y)`（因 `x` 是值传递，循环修改不影响外层循环变量 `i`）。主函数用 `t` 备份总组数，在 `while (T--)` 中以 `t - T` 生成从 1 递增的组号。

> **理解关键**：在题目上限 $T = 10\,000$、$R = 10^6$ 下，每组查询都暴力扫描 $[L, R]$ 并逐个试除会严重超时。若在 OJ 上处理满数据，应先用埃氏筛/欧拉筛预处理 $10^6$ 以内的素数表，再构造美素数个数的前缀和数组 `prefix[i]`，每次询问只需 $O(1)$ 输出 `prefix[R] - prefix[L - 1]`。

### 9. 各位数字不重复的整数个数
<!-- homework-topic: 各位数字不重复的整数个数 -->

**原题**　给定非负整数 `n`，计算从 0 到 $10^n$ 之间有多少个整数是由不同的数字组合成的。例如 `n=2` 时，统计 $0\le x<10^2$ 中各位数字不重复的整数，应去掉 11、22、…、99，结果为 91。

```text
样例输入：
1
2
样例输出：
10
91
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

// 计算排列组合数 P(n, r) = n * (n - 1) * ... * (n - r + 1)
int permutation(int n, int r) {
    if (r == 0) {
        return 1;
    } else {
        return n * permutation(n - 1, r - 1);
    }
}

int countNumbersWithUniqueDigits(int n) {
    // 计算每个数字长度下排列组合数的累加和
    int sum = 1;
    if (n > 0) {
        int end = (n > 10) ? 10 : n;
        for (int i = 0; i < end; i++) {
            sum += 9 * permutation(9, i);
        }
    }
    return sum;
}

int main() {
    int n;
    while (cin >> n) {
        cout << countNumbersWithUniqueDigits(n) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 按位数分类计数。先把单独的 `0` 计入初值 `sum = 1`；对于正整数，最高位有 1～9 共 9 种选择，剩下的 `i` 位从剩余 9 个数字（包含 0）中不重复选取，方案数为 $P(9, i)$：
>
> | 位数 $i + 1$ | 最高位选择 | 其余位排列 $P(9, i)$ | 该位数贡献 | 累计总数 `sum` |
> | --- | --- | --- | --- | --- |
> | 特例 `0` | — | — | 1 | 1（对应 $n = 0$） |
> | 1 位（$i = 0$） | 9 | $P(9, 0) = 1$ | 9 | 10（对应 $n = 1$） |
> | 2 位（$i = 1$） | 9 | $P(9, 1) = 9$ | 81 | 91（对应 $n = 2$） |
> | 3 位（$i = 2$） | 9 | $P(9, 2) = 72$ | 648 | 739（对应 $n = 3$） |
>
> 十进制数字总共只有 0～9 共 10 个，超过 10 位按抽屉原理必然出现重复数字，因此 `end = (n > 10) ? 10 : n` 在 10 处截断。程序按标准半开区间 $[0, 10^n)$ 计数，$n = 0$ 时返回 1。

> **误区**：数字 `0` 本身要单独计入初值 `sum = 1`，而正整数计数时最高位不能取 0，其余位才从剩下的 9 个数字（含 0）中排列；把 `0` 漏掉或少算最高位限制都会使总数偏差 1 或放大 10 倍。当 $n > 10$ 时答案保持不变而不是变成 0，这与部分程序直接返回 0 的写法不同。

### 10. 字典序第 k 个数
<!-- homework-topic: 字典序第 k 个数 -->

**原题**　整数序列 1、2、3、…、n 按字典序排序，给定 `n` 和 `k`，输出第 `k` 个整数。例如 `n=13,k=2`，字典序为 `[1,10,11,12,13,2,3,4,5,6,7,8,9]`，第 2 个是 10。

```text
样例输入：
18 5
22 7
30 13
样例输出：
13
15
20
```

**参考程序：**

```cpp
#include <iostream>
#include <stdio.h>
using namespace std;

// 返回多少个数字以前缀开始并在 N 内
int numbersBeginWith(int n, int prefix) {
    int fac = 1;
    int count = 0;

    for (int digit = 1; digit <= 9; digit++) {
        int min = prefix * fac;
        int max = prefix * fac + fac - 1;

        if (n < min) {
            break;
        } else if (min <= n && n <= max) {
            count += (n - min + 1);
            break;
        } else {
            count += fac;
        }
        fac *= 10;
    }
    return count;
}

int findKthNumber(int n, int k, int start = 0) {
    if (k > 0) {
        for (int i = (start == 0) ? 1 : 0; i <= 9; i++) { // 追加 0-9 到前缀
            int count = numbersBeginWith(n, 10 * start + i);
            if (k <= count) { // 如果 k <= count，则答案以前缀开头
                return findKthNumber(n, k - 1, 10 * start + i);
            }
            k -= count; // 如果答案不以前缀开头，则删除以此前缀开头的所有数字
        }
    }
    return start;
}

int main() {
    int n, k;
    while (cin >> n >> k) {
        cout << findKthNumber(n, k, 0) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 若把 1～n 真正排序会消耗 $O(n \log n)$ 时间；高效做法是把 1～n 视作一棵**十叉前缀树**（根下挂 1～9，每个结点下挂 0～9），字典序正好对应这棵树的前序遍历。
>
> - **`numbersBeginWith(n, prefix)`**：按十进制位数由短到长逐层统计以 `prefix` 开头的合法数字个数。当前层权值 `fac` 覆盖区间 `[prefix * fac, prefix * fac + fac - 1]`：若 `n < min` 说明已超出上界直接结束；若 `n` 落在区间内，累加截断长度 `n - min + 1` 后结束；否则整层满员，加上 `fac` 再把 `fac` 乘 10 进入下一层。
> - **`findKthNumber(n, k, start)`**：枚举当前前缀的后继数字 `i`（顶层无前导零从 1 起，其余层从 0 起）。若剩余目标 `k <= count`，说明第 k 个数就在这棵子树内，递归深入 `10 * start + i`，并令 `k - 1` 跳过该前缀本身；否则直接 `k -= count` 跳过整棵子树。当 `k == 0` 时，`start` 就是最终答案。

![十叉前缀树查找字典序第 k 个数过程：以 n=18, k=5 为例展示分层计数与子树剪枝路径，定位到 13](/images/cpp-review-rework/19-iv10-lex-prefix-tree.webp)

> **误区**：当 `n` 接近 $10^9$（`int` 上限）时，`numbersBeginWith` 里的 `prefix * fac` 和 `fac *= 10` 在 32 位 `int` 下可能溢出，大范围数据应将 `min`、`max`、`fac` 改为 `long long`。

## 总结

- **声明、重载与默认参数**：原型可省参数名但不能省类型；函数重载只看形参列表不看返回类型；默认参数必须从右向左连续设置；禁止在程序内调用 `main`。
- **作用域与存储期**：普通局部变量每次调用重新初始化，`static` 局部变量只初始化一次且跨调用保留，同名局部遮蔽全局时用 `::` 访问全局对象。
- **递归与工程边界**：先定基准再区分“先处理后递归”与“先递归后处理”，警惕二阶递归的指数重复计算；多文件项目用头文件保护隔离声明与定义，并留心原资料中勒让德公式漏乘 `x`、组合数中间溢出、股票未读组数 `N` 及四则运算除零等边界细节。

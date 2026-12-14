---
slug: "16-final-review-classroom"
title: "总复习（一）· 课堂习题"
summary: "14 道复习课习题与解析，覆盖求值顺序、循环、递归、函数指针和结构体数组。"
updatedAt: "2026-12-14"
content_type: "reference"
group: "homework"
displayNumber: "11"
tags: ["C++", "期末复习"]
sources: [{"kind": "article", "title": "复习课课堂习题原图", "url": "https://drive.google.com/drive/folders/16-3w7qEj5r1SGdoSHcNh79Rkm2MmeH2P"}]
---

14 道课堂习题按原图顺序编号。原图中的题 8 附有填空提示和运行结果，本篇其余答案为补充解答。补充内容统一放在引用块中。

## 题 1　`++x || ++y` 之后 y 的值

[原题图](https://drive.google.com/file/d/11M6BJv9o0VXzgnE58gDD7WF8R9SxNKdy/view?usp=drivesdk)

**题目**：执行下列语句后，y 的值是（　）。

```cpp
int x, y;
x=y=2;  ++x || ++y;
```

**选项**：A. 不确定　B. 0　C. 3　D. 2

> **补充解答**
>
> **答案**：D（y 仍为 2）
>
> **解析**：
>
> - `||` 先求左操作数。`++x` 让 x 变成 3，非零即真，右边随即短路，`++y` 根本不被求值，y 保持 2。
> - 内建的 `||` 和 `&&` 都先求左操作数，再决定是否求右操作数。若写成按位或 `++x | ++y`，两侧都会求值，`y` 就变成 3。按位或两侧的求值先后没有规定。

> **易错点**：把「短路」当成「编译器随意决定」。
>
> **验证**：
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> int main() {
>     int x, y;
>     x = y = 2;
>     ++x || ++y;                     // 左为真，右操作数不求值
>     cout << x << " " << y << endl;  // 3 2
>     return 0;
> }
> ```

## 题 2　连续赋值与后置自减

[原题图](https://drive.google.com/file/d/17ffPL85dyowLRoggVOVAtwBBVSfbtTDT/view?usp=drivesdk)

**题目**：设变量定义 `int x = 6, y, z;`，执行语句 `y = z = x--; y = x == z;` 后变量 y 的值是：

```cpp
int x = 6, y, z;
y = z = x--;    // 后置减：表达式值 6，x 变为 5
y = x == z;     // 5 == 6 为假，得 0 赋给 y
```

**选项**：A. 0　B. 1　C. 5　D. 6

> **补充解答**
>
> **答案**：A（0）
>
> **解析**：
>
> - `x--` 取的是自减前的值 6，所以 y、z 都得到 6，x 变成 5。赋值从右往左结合，`y = z = x--` 等价于 `y = (z = x--)`。
> - 第二句 `y = x == z` 中 `==` 的优先级高于 `=`，先得 `5 == 6` 即 false，再转换成 0 存入 y。

> **易错点**：
>
> - 若写成 `--x`，第一句会把 5 同时赋给 `y` 和 `z`，第二句比较 `5 == 5`，最终得到 1。
> - 如果把第二句错读成 `(y = x) == z`，就会先把 5 赋给 `y`，再丢弃比较结果。

## 题 3　条件运算符的右结合

[原题图](https://drive.google.com/file/d/1e6NSVBO8e2KtEldbR423xpoFW2gQni4I/view?usp=drivesdk)

**题目**：`int a=2014, b=2013, c=2012, d=2011;` 则以下条件表达式的值为（　）。

```cpp
a < b ? a : c < d ? c : d
```

**选项**：A. 2011　B. 2012　C. 2013　D. 2014

> **补充解答**
>
> **答案**：A（2011）
>
> **解析**：
>
> 条件运算符右结合，表达式等价于 `a < b ? a : (c < d ? c : d)`。`a < b` 为假，转到冒号后面；`c < d` 即 `2012 < 2011` 也为假，取 d，结果 2011。

> **易错点**：误按左结合算成 `(a < b ? a : c) < d ? c : d`。这条路会先得 c=2012，再判断 `2012 < 2011` 为假，仍取 d，答案巧合相同，但推导过程是错的。

## 题 4　do-while 与 switch 的叠加

[原题图](https://drive.google.com/file/d/1tRRPd6MqmN1g8KnUvPkZaY-ggEBrXc5-/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
using namespace std;
void main()
{ int x=5;
  do{
      switch(x%2)
      {
      case 1:x--; break;
      case 0:x++; break;
      }
      x--;
      cout<<x<<" ";
  }while(x>0);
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
> **解析**（逐轮追踪）：
>
> | 轮次 | 进入时 x | x%2 | switch 分支结果 | 再执行 x-- | 输出 | while 判定 |
> | --- | --- | --- | --- | --- | --- | --- |
> | 1 | 5 | 1 | x 减为 4 | 3 | `3 ` | 3 > 0 真 |
> | 2 | 3 | 1 | x 减为 2 | 1 | `1 ` | 1 > 0 真 |
> | 3 | 1 | 1 | x 减为 0 | -1 | `-1 ` | -1 > 0 假，退出 |
>
> - 每轮 case 1 让 x 减一次，switch 之后的 `x--` 又减一次，所以每轮净减 2。
> - 循环条件在输出后判断。本题第三次把 x 从 1 减到 -1，先输出带尾随空格的 -1，再退出。

> **易错点**：
>
> - 以为输出到 1 就停，忽略最后那次 `x--` 让条件变假。
> - 漏看 switch 后面还有一条 `x--`。
> - 忽略 x 为负时 `x%2` 得 -1、没有匹配分支的情况。本例 x 一直为正，碰不到。

> **理解关键**：`void main()` 是教材写法，不符合 C++ 标准。用 g++ 或 clang++ 编译需改成 `int main()` 并 `return 0;`。

## 题 5　continue 与累加

[原题图](https://drive.google.com/file/d/1jqlzUFnvFtFow3IEBExOEdNZlHkMFy78/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
using namespace std;
void main()
{ int i,s;
  for(i=1,s=0;i<20;i++)
  {
      if(i%2==0 || i%3==0) continue;
      cout<<i<<' ';
      s+=i;
  }
  cout<<s<<endl;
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
> **解析**：
>
> - 循环变量 1 到 19。被 2 或 3 整除的跳过，剩下 1、5、7、11、13、17、19。
> - 打印的数与累加的数完全一致，和为 1+5+7+11+13+17+19 = 73。
> - 循环体内没有换行，和值紧接在最后一个空格之后输出，整段只有一行。

> **易错点**：把和单独算成一行；把 19 之后误算进 21 或漏掉 1。

## 题 6　do-while 求各位数字之和

[原题图](https://drive.google.com/file/d/1lajgex-7jZyZYXRxrE-YJas3Vp-xzmC5/view?usp=drivesdk)

**程序**：

```cpp
#include <iostream>
using namespace std;
int sum(int n)
{
    int c=0;
    do{ c+=n%10; n/=10; } while(n);
    return c;
}
int main()
{
    cout<<sum(2013)<<'\t'<<sum(9876)<<endl;
}
```

> **补充解答**
>
> **输出**：
>
> ```text
> 6	30
> ```
>
> 两数之间是一个制表符。
>
> **解析**：
>
> - 每轮取个位累加，再整除 10 去掉个位，n 为 0 时结束。
> - 2013 → 3+1+0+2 = 6；9876 → 6+7+8+9 = 30。

> **关键结论**：传入 0 时循环仍执行一次，返回 0，结果正确；传入负数会得到负的「各位和」（如 -5 得 -5），题目假定非负。

## 题 7　递归输出二进制

[原题图](https://drive.google.com/file/d/1JCZI-3yo9Y10qhPScNtW_xYLWcs7Pzfa/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
#include<cmath>
using namespace std;
void trans(int n)
{
    if(n==0||n==1)
        cout<<n;
    else {
        trans(n/2);
        cout<<n%2;
    }
}
int main()
{
    trans(25);
    cout<<endl;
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
> **解析**：
>
> - 先递归处理 `n/2`，回溯时才输出 `n%2`，等于从高位到低位依次打印，正好是二进制写法。25 = 11001₂。
> - 终止条件把 0 和 1 直接输出，避免 `n/2` 一直停在 0 造成死递归。
> - `#include<cmath>` 在本程序里没有用到。

> **易错点**：把两句顺序调换（先输出后递归）会得到反序的 10011。

## 题 8　哥德巴赫猜想（填空）

[原题图](https://drive.google.com/file/d/1bxCWOjt0pcjSB7HG-6JknBfo4mx3fp5k/view?usp=drivesdk)

**题目**：以下程序验证哥德巴赫猜想：一个不小于 6 的偶数可以表示为两个素数之和，如 6=3+3，8=3+5，10=3+7。程序的一次运行结果如下，请在划线部分填入恰当的语句，使程序完整。

```cpp
#include<iostream>
#include<cmath>
using namespace std;
int fun1(int n)
{   int i,mark=1;
    if(n==1||n%2==0)  mark=0;
    for(i=3;i<=sqrt(n);i+=2)
    {
        if(n%i==0) { ___(1)___; }
    }
    return mark;
}
void fun2(int m)
{   int i;
    for(i=2;i<=m/2;i++)
    {
        if(___(2)___)            // 空2：i 与 m-i 都是素数
        {
            cout<<i<<"+"<<m-i<<" ";
            return;
        }
    }
}
int main()
{
    int x=20;
    ___(3)___;                   // 空3：调用函数
    cout<<endl;
    return 0;
}
```

**运行结果（原片批注）**：`3+17`

> **补充解答**
>
> **答案**：
>
> 1. `mark=0`
> 2. `fun1(i) && fun1(m-i)`（写成 `fun1(i)==1 && fun1(m-i)==1` 也对）
> 3. `fun2(x)`
>
> **解析**：
>
> - fun1 用标记法判素：先把 1 和偶数判为非素数，再从 3 开始按奇数试除到 √n，一旦发现因子就把标记清零。
> - fun2 从 2 枚举到 m/2，第一组「i 与 m-i 都通过 fun1」的组合即打印并返回。m=20 时 i=2 对应 2+18（18 非素数），i=3 对应 3+17，两者都是素数，输出 3+17。
>
> 空 1 位于 `if(n%i==0)` 的花括号内，题图注明「mark 置 0」。原判素函数会把 2 排除，给定的 20 仍会输出 3+17。
>
> 下面的版本可直接运行，并补齐素数判断的边界：
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> bool fun1(int n) {
>     if (n < 2) return false;
>     if (n % 2 == 0) return n == 2;
>     // 试除到平方根，写作 n / i 可避免 i * i 溢出。
>     for (int i = 3; i <= n / i; i += 2)
>         if (n % i == 0) return false;
>     return true;
> }
>
> // 拆成两个素数之和，只打印第一组解
> void fun2(int m) {
>     for (int i = 2; i <= m / 2; i++)
>         if (fun1(i) && fun1(m - i)) {
>             cout << i << "+" << m - i << endl;
>             return;
>         }
>     cout << "no answer" << endl;
> }
>
> int main() {
>     int x = 20;
>     fun2(x);                                // 输出 3+17
>     return 0;
> }
> ```

## 题 9　函数指针数组

[原题图](https://drive.google.com/file/d/1uAFBjI06yEzGMNDyy_IEqnV10XsORBW0/view?usp=drivesdk)

**程序**：

```cpp
int fun1(int,int,int);
int fun2(int,int,int);
int fun3(int,int,int);
void main()
{ ___(1)___;                        // 对 function 的声明
  int x,y,z,i;
  cin>>x>>y>>z;
  function[0]=fun1;  function[1]=fun2;  function[2]=fun3;
  for(i=0;i<3;i++)
      cout<<"fun No."<<i+1<<execute(x,y,z,___(2)___);
}
float execute(___(3)___)
{ return ((*funp)(a,b,c)); }
```

> **补充解答**
>
> **答案**：
>
> 1. `int (*function[3])(int,int,int)`
> 2. `function[i]`
> 3. `int a, int b, int c, int (*funp)(int,int,int)`
>
> **解析**：
>
> - 空 1 声明的是「数组」，元素类型为指向函数的指针，每个函数接收三个 int、返回 int。写成 `int *function[3](...)` 或 `int (*function)(...)` 都是另一种东西，前者不合法，后者是单个函数指针。
> - 循环里依次把三个函数地址塞进数组，再把 `function[i]` 作为第四个实参交给 execute。
> - execute 的第四个形参接受函数指针，体内 `(*funp)(a,b,c)` 通过它调用。形参表还需补上 a、b、c 三个 int。
> - `cout<<"fun No."<<i+1<<execute(...)`：`+` 的优先级高于 `<<`，先算 `i+1`，输出形如 `fun No.1` 后紧接结果数字，中间没有分隔符。
>
> `execute` 把被调函数的 `int` 返回值转换为 `float`。题目只给了三个函数原型，具体输出取决于它们的定义。独立编译时，入口用 `int main()`，并在调用前声明或定义 `execute`。
>
> 下面的独立版本补全了函数体，用于演示调用关系：
>
> ```cpp
> #include <iostream>
> using namespace std;
>
> int fun1(int a, int b, int c) { return a + b + c; }
> int fun2(int a, int b, int c) { return a * b * c; }
> int fun3(int a, int b, int c) { return a - b - c; }
>
> // 第四个形参：指向「三个 int 参数、返回 int」的函数
> float execute(int a, int b, int c, int (*funp)(int, int, int)) {
>     return (*funp)(a, b, c);            // int 结果隐式转成 float
> }
>
> int main() {
>     int (*function[3])(int, int, int);  // 空 1：函数指针数组
>     int x, y, z, i;
>     cin >> x >> y >> z;
>     function[0] = fun1;  function[1] = fun2;  function[2] = fun3;
>     for (i = 0; i < 3; i++)
>         cout << "fun No." << i + 1 << execute(x, y, z, function[i]) << endl;  // 空 2
>     return 0;
> }
> ```

## 题 10　指针参数与指针引用

[原题图](https://drive.google.com/file/d/1SREoDDtck7SAFWj2yDQ_70gfYAFcLaCV/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
using namespace std;
void func(int*, int*, int*&);
int main()
{
    int a=1, b=2;
    int *p=&a, *q=&b;
    func(p, q, p);
    cout<<"*p="<<*p<<", *q="<<*q<<endl;
}
void func(int *t1, int *t2, int *&rt)
{
    *t1 += 1;
    *t2 += 2;
    rt = t1;
    *rt += 3;
    cout<<"*t1="<<*t1<<", *t2="<<*t2<<", *rt="<<*rt<<endl;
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
> **解析**（按语句顺序追值）：
>
> | 语句 | 效果 |
> | --- | --- |
> | `*t1 += 1` | t1 指向 a，a 由 1 变 2 |
> | `*t2 += 2` | t2 指向 b，b 由 2 变 4 |
> | `rt = t1` | rt 是 main 中 p 的引用，让 p 重新指向 a（原本就指向 a，指向不变） |
> | `*rt += 3` | 通过 p 改 a，a 由 2 变 5 |
>
> func 内三个指针分别指向 a（5）、b（4）、a（5）；回到 main，`*p` 为 5，`*q` 为 4。

> **易错点**：
>
> - 以为 `rt = t1` 能改 a 的值。它只改动「指针指向」，不动被指对象。
> - 以为传指针就能改 main 里 p 的指向。要用 `int*&` 让形参成为 p 本身才行；形参写成 `int *rt` 只是副本。
> - 顺带留意：本题 `rt = t1` 指向没变，所以形参用不用引用，输出完全一样。引用真正起作用的情形是把 rt 指向 t2，那时 p 会跟着改指向，`*p` 的结果才不同。

## 题 11　递归求 pₙ(x)（填空）

[原题图](https://drive.google.com/file/d/1-6_-aI-Pi0XZ02KaZp4uGOpGOJupv_sK/view?usp=drivesdk)

**题目**：编写程序，从键盘输入 x 和 n 的值，使用递归函数求 pₙ(x) 的值。

$$
p_n(x)=\begin{cases}
1 & n=0\\
x & n=1\\
3p_{n-1}(x)-2p_{n-2}(x) & n>1
\end{cases}
$$

```cpp
#include<iostream>
using namespace std;
double p( double x, int n );
int main()
{   int n;
    double x;
    cout<<"please input x and n:";
    cin>>x>>n;
    cout<<"p("<<x<<","<<n<<")="<<p(x,n)<<endl;
}
double p( double x, int n )
{
    double t1,t2;
    if( n == 0 )
        ___(1)___;
    else
        if( n == 1 )
            ___(2)___;
        else
        {
            ___(3)___;
            ___(4)___;
            return t1-t2;
        }
}
```

> **补充解答**
>
> **答案**：
>
> 1. `return 1`
> 2. `return x`
> 3. `t1 = 3*p(x, n-1)`
> 4. `t2 = 2*p(x, n-2)`
>
> **解析**：
>
> - 返回值已固定写成 `t1-t2`，所以只能让 t1 承担 `3p_{n-1}`、t2 承担 `2p_{n-2}`，系数必须留在赋值里。若想把系数挪到 return，得改写 `return 3*t1-2*t2;`，那就与给出的代码不符。
> - 两个递归调用互不依赖。直接递归会重复计算相同的 `p(x, k)`，调用次数按指数增长。若要处理较大的 `n`，可用两个变量迭代保存前两项。

> **关键结论**：递推式的定义域是非负整数。传入负数时，原样程序无法到达 0 或 1，应在调用前检查输入。

## 题 12　字符数组截断

[原题图](https://drive.google.com/file/d/1mLgR7pAQlvrco2jv0Vti-DjD9iMgv-7g/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
using namespace std;
#include "string.h"
void main()
{ int i,n;
  char s[101]="abcdef!g";
  cout<<"处理前： "<<s<<endl;
  n=strlen(s);
  for(i=n-1;i>=0;i--)
      if(s[i]=='!') break;
  s[i+1]='\0';
  cout<<"处理后： "<<s<<endl;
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
> **解析**：
>
> - 从尾部往前找 `'!'`，找到时 i=6，把 `s[7]` 改成结束符，'!' 及其之前的内容保留，后面的 g 被截掉。
> - `strlen` 只数字符，不算结束符，这里 n=8，数组容量 101 很充裕。

> **关键结论**：
>
> - 串里没有 `'!'` 时，循环结束于 `i=-1`，向 `s[0]` 写入结束符会把字符串清空。若要求找不到时保留原串，应只在 `i>=0` 时截断。
> - `'!'` 位于末尾时 `s[n]` 原本就是结束符，字符串不变。

> **理解关键**：`#include "string.h"` 是 C 头文件的写法，写成 `<cstring>` 更合现代习惯；后者把 `strlen` 放进 std 命名空间。

## 题 13　二维数组与指针下标

[原题图](https://drive.google.com/file/d/1S_EJK7jvLXmnBuM55IhaoS6KxvnU2dQ4/view?usp=drivesdk)

**程序**：

```cpp
#include<iostream>
using namespace std;
void main()
{
    int x[3][3],i,j;
    for (i=0;i<3;i++)
        for (j=0;j<3;j++)
            *(*(x+i)+j)=i-j;
    for (i=0;i<3;i++)
        for (j=0;j<3;j++) cout<<x[i][j]<<" ";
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
> **解析**：
>
> - `*(*(x+i)+j)` 与 `x[i][j]` 完全等价：`x+i` 是第 i 行的地址（类型 `int(*)[3]`），解引用得到行首指针，再加 j 后解引用取元素。
> - 元素值等于行号减列号，三行依次是 0 −1 −2、1 0 −1、2 1 0。
> - 二维数组按行连续存放，行优先输出，且没有 endl，九个数字连同各自后面的空格排在同一行。

> **易错点**：
>
> - 把 `*(*(x+i)+j)` 当成 `x[j][i]` 的转置。
> - 以为 `x+i` 是「第 i 个元素」，实际跨过的是整行。
> - 以为每行会换行。

## 题 14　索引数组排序结构数组（填空）

[原题图](https://drive.google.com/file/d/1fLd5bifxrf0naNNPIOU-3-mdsjq4466T/view?usp=drivesdk)

**题目**：以下程序的功能是利用索引数组对结构数组以某一成员的 score 为关键字按升序排序。请将程序补充完整。

```cpp
#include <iostream>
using namespace std;
struct student
{
    char name[10];
    unsigned int id;
    int score;
};
int main()
{   int i;
    const int N=4;
    student classOne[N]={ {"Jack",1002,95},{"Mary",1001,88},
                          {"Leo",1004,77},{"Frank",1007,67} };
    student * pa[N];
    student * temp;
    for(int j=0;j<N;j++)
        ___(1)___;
    for (i=1; i<N; i++)                 // 冒泡法排序
    {   for(int j=0; j<N-i; j++)
        {
            if ( ___(2)___ )
            {
                ___(3)___;
                ___(4)___;
                ___(5)___;
            }
        }
    }
    for(i=0;i<N;i++)
        cout<<pa[i]->name<<'\t'<<pa[i]->id<<'\t'<<pa[i]->score<<endl;
}
```

> **补充解答**
>
> **答案**：
>
> 1. `pa[j]=&classOne[j]`
> 2. `pa[j]->score > pa[j+1]->score`
> 3. `temp=pa[j]`
> 4. `pa[j]=pa[j+1]`
> 5. `pa[j+1]=temp`
>
> **输出**：
>
> ```text
> Frank	1007	67
> Leo	1004	77
> Mary	1001	88
> Jack	1002	95
> ```
>
> 各列之间是制表符。
>
> **解析**：
>
> - 空 1 把索引数组的每个元素指向结构数组的对应元素，之后所有操作都通过指针进行。
> - 冒泡升序：相邻两项比较 score，前者大于后者就交换。因为交换的是指针，只调整 pa 的顺序，classOne 的物理顺序保持 Jack、Mary、Leo、Frank。
> - temp 必须是 `student *`，与 pa 的元素同类型；三次交换构成标准的两两互换。

> **易错点**：
>
> - 写成 `temp=classOne[j]`，类型不匹配，编译不通过。
> - 比较写成 `pa[j] > pa[j+1]`，比的是地址大小，与成绩无关。
> - 内层条件误写成 `j<N`，越界访问 `pa[N]`。
> - 把 `pa[j]->score` 写成 `(*pa[j]).score` 虽然等价，但漏掉指针间接就变成 `pa[j].score`，编译报错。

## 课堂小结

> **补充说明**

> **关键结论**
>
> - 跟踪表达式时，先按优先级和结合性分组，再检查短路和前后置自增。循环题逐次记录条件判断、`break` 和 `continue` 发生的位置。
> - 递归先定终止条件，再看处理动作是在调用之前还是回溯时发生。按递推式填空时要保留各项系数。
> - 指针题分别记录指针指向与对象值。二维数组的行指针按整行前进，结构体指针数组可以只调整访问顺序。字符串截断要检查找到分隔符和找不到分隔符两种情况。

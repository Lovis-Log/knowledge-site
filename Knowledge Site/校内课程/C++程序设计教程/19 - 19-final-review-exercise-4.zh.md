---
slug: "19-final-review-exercise-4"
title: "总复习（一）· 习题 4（函数）"
summary: "37 道题，复习函数原型、重载、存储期、递归和多文件程序，附逐题解析。"
updatedAt: "2026-12-14"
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
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 答案 | D | B | B | A | C | D | B | C | A | C | D | B | C | C | B | A | A |

### 1. 正确的函数原型

**原题**　以下正确的函数原型为（D）。

- A. `fun1( int x; int y );`
- B. `void fun1( x, y );`
- C. `void fun1( int x, y );`
- D. `void fun1( int, int );`

> **补充说明**
>
> **答案：D。** 函数原型由返回类型、函数名和参数类型列表组成，参数名可以省略。D 的两个参数都写明了类型 `int`，正确。A 用分号分隔参数，语法错误；B 的参数没有类型；C 的第二个参数 `y` 没有类型。

### 2. 函数调用语句

**原题**　有函数原型 `int f2(int, int);`，以下正确的调用语句是（B）。

- A. `int a=fun2(1);`
- B. `cout<<fun2(3,4);`
- C. `int a=fun2(1)+fun(2);`
- D. `cout<<fun2(3+4);`

> **补充说明**
>
> **答案：B。** `f2` 需要两个 `int` 实参，B 提供 `3,4`，且返回值可以输出。A 只给一个实参；C 只给一个实参且 `fun` 未声明；D 只给一个实参（`3+4` 是一个值）。

> **易错点**：原题原型写的是 `f2`，四个选项却写成了 `fun2`，这是原资料的排版不一致。按命题意图，选项中的 `fun2` 应理解为 `f2`，答案 B。若严格按字面，`fun2` 未声明，B 也会编译失败；考试时应按“函数名为 f2”来理解。

### 3. 返回 `void` 的函数调用

**原题**　有函数原型 `void fun3(double);`，以下正确的调用语句是（B）。

- A. `double a=fun3(0.15);`
- B. `fun3(0.34);`
- C. `double a=fun3(0.1)+f3(0.2);`
- D. `cout<<fun3(3.4);`

> **补充说明**
>
> **答案：B。** `fun3` 返回 `void`，不能把返回值赋给 `double`，也不能参与算术运算或输出。B 只是调用，正确。A、C、D 都试图使用 `void` 值；C 还使用了未声明的 `f3`。

### 4. 正确的函数定义

**原题**　以下正确的函数定义是（A）。

- A. `int fun4(int a, int b) { return a+b; }`
- B. `void fun4(int a, int b) { return a+b; }`
- C. `int fun4(int a, int b) { fun4 = a+b; }`
- D. `void fun4(int a, int b){ fun4 = a+b; }`

> **补充说明**
>
> **答案：A。** A 的返回类型是 `int`，`return a+b;` 类型匹配。B 的返回类型是 `void`，却 `return` 一个 `int` 值，错误。C、D 把函数名 `fun4` 当成变量赋值，函数名不是可修改的左值，错误。

### 5. 正确的函数定义（无返回值）

**原题**　以下正确的函数定义是（C）。

- A. `void fun5();{ cout<<"Call f5\n";}`
- B. `void fun5() { return f5;}`
- C. `void fun5() { cout<<"Call f5\n";}`
- D. `void fun5() { return 5;}`

> **补充说明**
>
> **答案：C。** C 的定义完整，函数体输出字符串，返回类型 `void` 与没有返回值匹配。A 在函数头后多了一个分号，变成声明，后面的 `{...}` 是命名空间作用域中的孤立语句块，非法。B 返回函数名 `f5`，类型不匹配；D 在 `void` 函数中返回 `5`，错误。

### 6. 正确的重载函数

**原题**　以下正确的重载函数是（D）。

- A. `int fun(int,double); double fun(int, double);`
- B. `int fun(int, double); int fun(int, double);`
- C. `int fun(int=0); int fun(int);`
- D. `int fun(int, double); int fun(int, double, double);`

> **补充说明**
>
> **答案：D。** 函数重载要求同名函数的**参数列表**不同（参数个数、类型或顺序不同），仅返回类型不同不算重载。A、B 的参数列表完全相同，只是返回类型不同（A）或完全相同（B），不能构成重载；C 中默认参数不改变函数签名，两个声明仍是同一个 `int fun(int)`，属于重复声明；D 的参数个数不同，是合法重载。

### 7. 默认参数的定义

**原题**　下列函数参数默认值定义错误的是（B）。

- A. `Fun(int x,int y=1);`
- B. `Fun(int x=2,int y);`
- C. `Fun(int x=10);`
- D. `Fun(int x=f()); // 假定函数 f() 已经定义`

> **补充说明**
>
> **答案：B。** 默认参数必须从右向左连续给出：如果一个参数有默认值，它右边的所有参数都必须有默认值。B 中 `x` 有默认值而右边的 `y` 没有，错误。A、C 的默认参数都在参数列表末尾；D 的默认值可以是已声明函数的调用，合法。

### 8. 函数定义与调用

**原题**　关于函数定义和调用的说法正确的是（C）。

- A. 函数能嵌套调用，也能嵌套定义
- B. 函数不能嵌套调用，也不能嵌套定义
- C. 函数能嵌套调用，但不能嵌套定义
- D. 函数不能嵌套调用，但能嵌套定义

> **补充说明**
>
> **答案：C。** C++ 不允许在一个函数体内部再定义另一个函数（不能嵌套定义），但函数之间可以互相调用（可以嵌套调用）。

### 9. 多个函数之间的关系

**原题**　在 C++ 中，一个项目可以包含多个函数，它们之间是（A）。

- A. 独立定义的
- B. 嵌套定义的
- C. 根据调用关系定义的
- D. 根据调用顺序定义的

> **补充说明**
>
> **答案：A。** 每个函数都是独立定义的，函数之间通过调用建立关系；定义时并不需要按调用顺序排列，只要在使用前有声明即可。

### 10. 项目中只能有一个的函数

**原题**　一个项目中只能有一个的函数是（C）。

- A. 系统库函数
- B. 自定义函数
- C. 主函数
- D. 在其他文件中定义的函数

> **补充说明**
>
> **答案：C。** 一个程序只能有一个 `main` 函数作为入口；库函数、自定义函数都可以有多个。

### 11. 不正确的调用

**原题**　一个项目中包含三个函数：`main`、`fa` 和 `fb`，它们之间不正确的调用是（D）。

- A. 在 `main` 函数中调用 `fb` 函数
- B. 在 `fa` 函数中调用 `fb` 函数
- C. 在 `fa` 函数中调用 `fa` 函数
- D. 在 `fb` 函数中调用 `main` 函数

> **补充说明**
>
> **答案：D。** `main` 是程序入口，标准 C++ 规定 `main` 不应在程序中被调用；在 `fb` 中调用 `main` 是不正确的。A、B 是普通函数调用；C 是递归调用，都是允许的。

### 12. 函数调用的信息管理

**原题**　实现函数调用需要（B）进行信息管理。

- A. 队列
- B. 堆栈
- C. 数组
- D. 参数

> **补充说明**
>
> **答案：B。** 函数调用时，返回地址、参数、局部变量等信息保存在栈帧中，函数返回时按后进先出的顺序恢复，所以用堆栈。

### 13. 递归调用的描述

**原题**　关于递归调用不正确的描述是（C）。

- A. 递归调用和嵌套调用都是通过堆栈管理实现的
- B. 函数直接或间接调用自己称为递归调用
- C. 递归终止条件必须为参数值等于 0
- D. 递归算法的问题规模必须是逐步缩小的

> **补充说明**
>
> **答案：C。** 递归的终止条件可以是任何能判断递归结束的条件，不一定是“参数等于 0”；例如按范围递归时可以是 `low > high`，按字符串递归时可以是空串。A、B、D 都是递归的正确描述。

### 14. 自动存储变量

**原题**　自动存储变量是指（C）。

- A. 自动指定存储地址的变量
- B. 自动更新数据的变量
- C. 在程序块执行时生成，块结束时释放的变量
- D. 在项目执行时生成，项目结束时释放的变量

> **补充说明**
>
> **答案：C。** 自动存储变量（局部变量）在进入其作用域时创建，离开作用域时释放，通常分配在栈上。D 描述的是静态存储期。

### 15. 函数中的静态变量

**原题**　在函数中声明的静态变量（B）。

- A. 在函数体中可见，函数结束调用时释放
- B. 在函数体中可见，项目结束调用时释放
- C. 在项目中可见，函数结束调用时释放
- D. 在项目中可见，项目结束调用时释放

> **补充说明**
>
> **答案：B。** 函数内的 `static` 局部变量作用域仍限于函数体（在函数体中可见），但存储期是静态的，从程序开始到程序结束一直存在，不会在函数返回时释放。

### 16. 全局变量

**原题**　全局变量指的是（A）的变量。

- A. 在项目所有文件可访问
- B. 当前文件的所有代码可访问
- C. 任何自动初始化为 0
- D. 具有文件作用域

> **补充说明**
>
> **答案：A。** 全局变量定义在所有函数之外，具有外部链接时可以被项目中的其他文件通过 `extern` 声明访问。B、D 描述的是文件作用域（例如 `static` 全局变量），不是“全局”的完整含义；C 不是定义。

### 17. 访问被局部变量遮蔽的全局变量

**原题**　当局部变量与全局变量同名时，若要在局部块内访问全局变量，使用（A）运算符。

- A. `::`
- B. `:`
- C. `.`
- D. `->`

> **补充说明**
>
> **答案：A。** 作用域解析运算符 `::` 前面不加类名或命名空间名时，表示全局作用域，例如 `::x` 访问全局变量 `x`。`.` 用于对象成员，`->` 用于指针成员，`:` 不是这个用途。

## 二、写出程序的运行结果（7 题）

> **补充说明**
>
> 本节各题的「输出」为原资料纸面运行结果的转录，保留原文；各题解析为补充说明。

### 1. 局部变量与 `pow`

```cpp
#include<iostream>
using namespace std;
#include<cmath>
int f( int );
int main()
{ int i;
for( i = 0; i < 3; i ++ )
      cout << f( i ) << endl;
}
int f( int a )
{ int b = 0, c = 1;
b++; c++;
return int( a + pow( double(b), 2 ) + c );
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
> **解析：** `f` 的局部变量 `b`、`c` 每次调用都重新初始化：`b` 从 0 变 1，`c` 从 1 变 2。`pow(double(b), 2)` 是 $1^2=1$，所以返回 `a + 1 + 2 = a + 3`。`i=0,1,2` 时分别输出 3、4、5。

### 2. 默认参数

```cpp
#include<iostream>
using namespace std;
void func(int a, int b, int c = 3, int d = 4 );
int main()
{ func( 10, 15, 20, 30 );
func( 10, 11, 12 );
func( 12, 12 );
}
void func( int a, int b, int c, int d )
{ cout<<a<<'\t'<<b<<'\t'<<c<<'\t'<<d<< endl;      }
```

**输出（各项之间为制表符）：**

```text
10	15	20	30
10	11	12	4
12	12	3	4
```

> **补充说明**
>
> **解析：** 默认参数从右向左匹配。第一次四个实参都给出；第二次只给三个，`d` 用默认值 4；第三次只给两个，`c`、`d` 都用默认值 3、4。

### 3. 值传递与函数调用

```cpp
#include<iostream>
using namespace std;
int f2( int, int );
int f1( int a, int b )
{ int c;
a += a; b += b;
c = f2( a+b, b+1 );
return c;
}
int f2( int a, int b )
{ int c;
c = b % 2;
return a + c;
}
int main()
{ int a = 3, b = 4;
cout << f1( a, b ) << endl;
}
```

**输出：**

```text
15
```

> **补充说明**
>
> **解析：** `f1` 的参数是值传递，`a`、`b` 是 `main` 中实参的副本。进入 `f1` 时 `a=3,b=4`；`a += a` 得 6，`b += b` 得 8；调用 `f2(6+8, 8+1)` 即 `f2(14,9)`。`f2` 中 `c = 9 % 2 = 1`，返回 `14 + 1 = 15`。`main` 中的 `a,b` 不受影响。

### 4. 递归打印三角形

```cpp
#include<iostream>
using namespace std;
void print(int x,int y,char ch)
{ int i;
   if(x )
      {

      for( i=0; i<y; i++ )
            cout <<" ";
      for(i=0;i<2*x-1;i++)
            cout<<ch;
        cout <<endl;
        print( x-1,y+1 ,ch);
      }
}
int main()
{ print( 3,0,'*' );
}
```

**输出（注意前两行的前导空格）：**

```text
*****
 ***
  *
```

> **补充说明**
>
> **解析：** `print(3,0,'*')` 先输出 0 个空格和 $2\times3-1=5$ 个星号，换行；递归 `print(2,1,'*')` 输出 1 个空格和 3 个星号；再递归 `print(1,2,'*')` 输出 2 个空格和 1 个星号；`print(0,3,'*')` 因 `x==0` 停止。每层 `y` 增加 1，所以形成右对齐的倒三角形。

### 5. Hermite 多项式（递归）

```cpp
#include<iostream>
#include<iomanip>
using namespace std;
double Hermit( double x,int n );
int main()
{
int n=3;
     double x=2.0;
     cout << "Hermit(" << fixed<<setprecision(1)<<x<< "," << n << ")=" << Hermit(x,n);
}

double Hermit( double x,int n )
{
if( n == 0 )
          return 1;
      else
           if( n == 1 )
                 return 2*x ;
           else
                 return 2*x*Hermit( x, n-1 )- 2*(n-1)*Hermit( x, n-2 );
}
```

**输出：**

```text
Hermit(2.0,3)=40.0
```

> **补充说明**
>
> **解析：** 这是 Hermite 多项式的递推：$H_0(x)=1$，$H_1(x)=2x$，$H_n(x)=2xH_{n-1}(x)-2(n-1)H_{n-2}(x)$。当 `x=2.0` 时：$H_2=2\times2\times4-2\times1\times1=14$；$H_3=2\times2\times14-2\times2\times4=56-16=40$。`fixed<<setprecision(1)` 让 `x` 和结果都保留一位小数，所以输出 `2.0` 和 `40.0`。

### 6. 递归求年龄

```cpp
#include<iostream>
using namespace std;
int age( int n )
{ int f;
if( n == 1 )
     f = 10;
else
     f = age( n-1 ) + 2;
return f;
}
int main()
{ cout << "age : " << age( 5 ) << endl;   }
```

**输出：**

```text
age : 18
```

> **补充说明**
>
> **解析：** 递归关系是 `age(1)=10`，`age(n)=age(n-1)+2`。展开：`age(5)=age(4)+2=age(3)+4=age(2)+6=age(1)+8=18`。

### 7. 全局变量与静态局部变量

```cpp
#include<iostream>
using namespace std;
int sub( int, int );
int a = 1;
int main()
{ int m = 1, n = 2, f;
f = sub( m, n );
cout << a << '\t' << f << endl;
f = sub( m, n );
cout << a << '\t' << f << endl;
}
int sub( int c, int d )
{ static int m = 2, n = 5;
cout << m << '\t' << n << '\t' << endl;
a = ++a; c = m++; d = n++;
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
> **解析：** 全局变量 `a` 初值为 1；`sub` 内的 `static int m=2,n=5` 是静态局部变量，只在第一次调用时初始化，之后保留上次的值，并且会遮蔽 `main` 中的 `m,n`。
>
> 第一次 `sub(1,2)`：输出静态 `m=2,n=5`；`a = ++a` 使全局 `a` 变为 2；`c = m++` 使 `c=2`、静态 `m=3`；`d = n++` 使 `d=5`、静态 `n=6`；返回 `c+d=7`。`main` 输出 `2` 和 `7`，即第一组 `2 5`（`sub` 内）和 `2 7`（`main`）。
>
> 第二次 `sub(1,2)`：输出静态 `m=3,n=6`；`a = ++a` 使 `a=3`；`c = m++` 得 `c=3`、`m=4`；`d = n++` 得 `d=6`、`n=7`；返回 9。`main` 输出 `3` 和 `9`。

> **理解关键**：现代 C++ 的求值顺序规则保证这里先自增再赋值，结果是确定的；但 `a = ++a;` 这种自赋值写法可读性差，旧教材/旧编译器上也容易引起争议，工程中应直接写 `++a;`。

## 三、程序填空（3 题）

### 1. 递归求多项式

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
#include<iostream>
using namespace std;
double p( double x,int n );
int main()
{ int n;
    double x;
    cout << "please input x and n:";
    cin >> x >> n;
    cout << "p(" << x << "," << n << ")=" << p( x,n ) <<endl;
}
double p( double x,int n )
{
    double t1,t2;
    if( n == 0 )
            ____(1)____ ; // return 1;
    else
          if( n == 1 )
                ____(2)____ ; // return x;
          else
                {
                 ____(3)____ ; // t1 = 3*p( x,n-1 );
                  ____(4)____ ; // t2 = 2*p( x,n-2 );
                     return t1-t2;
                }
}
```

**答案：**

1. `return 1;`
2. `return x;`
3. `t1 = 3 * p(x, n - 1);`
4. `t2 = 2 * p(x, n - 2);`

> **补充说明**
>
> **解析：** 两个基准情形分别对应 $n=0$ 和 $n=1$；$n>1$ 时先递归求 $p_{n-1}$ 和 $p_{n-2}$，分别乘 3 和 2，再相减。注意递归调用必须使用 `n-1`、`n-2`，规模逐步缩小。

### 2. 验证哥德巴赫猜想

**原题**　以下程序验证哥德巴赫猜想：一个不小于 6 的偶数可以表示为两个素数之和，如 $6=3+3$、$8=3+5$、$10=3+7$。程序的一次运行结果如下：

```text
3+17
```

```cpp
#include<iostream>
#include<cmath>
using namespace std;
int fun1(int n)
{ int i,mark=1;
      if(n==1||n%2==0) mark =0;
      for(i=3;i<=sqrt(n);i+=2)
      {         if(n%i==0)
{               ____(1)____ ;       }    } // mark =0
      return mark;}
void fun2(int m)
{ int i;
      for(i=2;i<=m/2;i++)
      {         if( ____(2)____ ) // fun1(i)&&fun1(m-i)
           {
                cout<<i<<"+"<<m-i<<" ";
                return;       }    }
}
int main()
{
     int x=20;
            ____(3)____ ; // fun2(x)
     cout<<endl;
     return 0;
}
```

**答案：**

1. `mark = 0;`
2. `fun1(i) && fun1(m - i)`
3. `fun2(x);`

> **补充说明**
>
> **解析：** `fun1(n)` 判断 `n` 是否为素数：先把 1 和偶数标记为非素数，然后从 3 开始只检查奇数因子，发现因子就把 `mark` 置 0。`fun2(m)` 枚举 `i=2..m/2`，若 `i` 与 `m-i` 都是素数，输出这一对并返回。`main` 中 `x=20`，调用 `fun2(20)`，第一对满足条件的是 3 和 17，所以输出 `3+17`。

> **易错点**：`fun1` 把 2 也当成非素数（`n%2==0`），所以 `fun2` 不会使用 2 作为加数。若不小于 6 的偶数能拆成两个素数，两项必定都是奇数。用 2 作一项，另一项就是不小于 4 的偶数。程序实际只对 $20$ 搜索，找到 $3+17$。另有 `fun1(0)` 会返回 1（0 不是素数），但本题的 `i>=2`，不会传入 0。

### 3. 整数反向输出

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
#include<iostream>
#include<cmath>
using namespace std ;
void fun1(int) ;
int main ()
{
       int i_num ;
       while(cin >> i_num)
       {
       if(i_num<0)   ____(1)____ ; // cout<<'-'
       fun1( ____(2)____ ) ; // abs(i_num)
       cout << endl ;
       }
}
void fun1 ( int num )
{
     cout << num % 10 ;
     if ( num/10 != 0 )
                fun1( ____(3)____ ) ; // num/10
}
```

**答案：**

1. `cout << '-'`
2. `abs(i_num)`
3. `num / 10`

> **补充说明**
>
> **解析：** 负数先输出负号，再用绝对值反转，避免 `%` 和 `/` 对负数的符号问题。`fun1` 先输出当前数的个位 `num % 10`，如果去掉个位后还不为 0，就递归处理 `num / 10`。因为先输出个位再递归，所以结果是逆序。例如 234567：输出 7、6、5、4、3、2，得到 765432；-12：先输出 `-`，再反转 12 得 21，结果是 -21。

> **易错点**：`abs(INT_MIN)` 在补码下可能溢出，因为 `INT_MIN` 的绝对值无法用 `int` 表示；题目数据通常不会取到这个值。

## 四、程序设计（10 题）

### 1. 双曲正弦函数求值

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
#include<iostream>
#include<cmath>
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
> **解析：** 先写双曲正弦函数 `sh`，再用它组合出分子和分母。`while(cin>>x)` 支持多组输入。代入 $x=1$：$\operatorname{sh}1\approx1.1752$，分子 $\operatorname{sh}(2.1752)\approx4.345$，分母 $\operatorname{sh}2+\operatorname{sh}3\approx3.627+10.018=13.645$，商约为 0.318451。

### 2. 幂和之比与溢出判断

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
#include<iostream>
#include<cmath>
#include<iomanip>
using namespace std;
double f( long k,long num );
int main()
{
    long m, n, p;
    double s, f1, f2, f3;
    while(cin>>m>>n>>p){
         f1=f( 1, m );
         f2=f( 3, n );
         f3=f( 5, p );
         if ( f1&&f2&&f3 )
         {
               s = ( f1 + f2) /f3;
               cout << fixed << setprecision(4) << s << endl;
         }
         else
               cout<<"Overflow"<<endl;
      }
    return 0;
}
double f( long k,long num )
{
    long i;
    double sum=0;
    for( i=1; i<=num && sum<2147483647; i++ )
         sum = sum + pow( double (i),double (k) );
    if (i<=num)
         return 0; //溢出时返回
    return sum;
}
```

> **补充说明**
>
> **解析：** `f(k,num)` 计算 $\sum_{i=1}^{num} i^k$，用 `pow` 求幂。循环条件里加了 `sum < 2147483647`（`INT_MAX`），一旦累加和达到 int 上限就提前停止；如果停止时 `i <= num`，说明还没加完，返回 0 表示“溢出”。`main` 分别求 $k=1,m$、$k=3,n$、$k=5,p$ 的三段和，任意一段为 0 就输出 `Overflow`；否则按公式相除，保留 4 位小数。

> **理解关键**：这里的“溢出”是按 `int` 范围判断的，不是 `double` 真正的溢出。`sum` 是 `double`，本身能表示更大的数；参考程序用 `INT_MAX` 作为题目约定的上限。另外在 Windows 上 `long` 是 32 位，和 `int` 范围相同；若在 64 位 Linux 上，`long` 是 64 位，但这个 `sum` 判断仍然按 int 上限执行。样例 1 2 3：$\dfrac{1+1+8}{1+32+243}=\dfrac{10}{276}\approx0.0362$；2 3 4：$\dfrac{3+36}{1+32+243+1024}=\dfrac{39}{1300}=0.0300$；1 200 300 时，`f(5,300)` 的 `sum` 在累加过程中超过 `2147483647`（`INT_MAX`）后，循环条件不再成立，而 `i` 仍不超过 300，`f` 返回 0；`main` 的 `if (f1&&f2&&f3)` 因 `f3` 为 0 而不成立，输出 `Overflow`。

### 3. 线性同余随机数与四则运算练习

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
#include<iostream>
using namespace std;
int Rand(int,int);            // 生成指定范围的随机数

int main()
{
    int w,i,r,t = 0;
    char op,answer;
    int a,b,d;
    while(1)         // 练习开始
    {
         cout<<"Start now? (Y or N)\n" ;
         cin>>answer;
         if (answer=='N'||answer=='n') break;
         while(1)
         {
              cout << "Please enter difficulty (1 or 2):";
              cin >> w;
              if ( w != 1 && w != 2 )
                    cout << "Input error, please re-enter!" << endl;
              else break ;
         }
         while(1)
         {
              cout << "Please enter the type of operation (+, -, *, /):" ;
              cin >> op;
              if ( op != '+' && op != '-' && op != '*' && op != '/' )
                    cout << "Input error, please re-enter!" << endl;
              else
                    break;
         }
         // 出 10 道题，每题 10 分
         t=0;
         for( i=1; i<=10; i++ )
         {
              while(1)
              {
                    if( w == 1 )
                          { a = Rand(0,10); b = Rand(0,10); }
                    else
                          if( w == 2 )
                                { a = Rand(10,100); b = Rand(10,100); }
                    if ( op == '-' )
                          if ( a<b ) continue ;                  // 使被减数大于减数
                    if ( op == '/' )
                          if ( int( a/b ) != (a / b) ) continue;    // 只做结果为整数的除法
                    break;
              }
              cout << a << op << b << '=';
              cin >> d;
              switch ( op )
              {
                    case '+': r = a + b; break;
                    case '-': r = a - b; break;
                    case '*': r = a * b; break;
                    case '/': r = a / b; break;
              }
              if ( r == d )
              {
                    cout << "You're right, get 10 points." << endl;
                    t = t + 10;
              }
              else
                    cout << "answer incorrectly." << endl;
         }
         cout << "Your grades are: " << t << endl;
    }
}

int Rand(int m, int n)
{
    static int r;         // 静态变量保留上一个随机数
    do
    {
         r = ( 25173*r + 13849 ) % 65536 ;
    } while (r<m||r>=n);
    return r;
}
```

> **补充说明**
>
> **解析：** `Rand(m,n)` 用线性同余公式更新静态变量 `r`，并用 `do-while` 反复取数，直到落在 `[m,n)` 区间。`main` 先询问是否开始；`N/n` 退出。难度只接受 1 或 2，运算类型只接受四个符号，非法输入会提示并重新输入。每轮出 10 题：一级取 `Rand(0,10)`（0～9），二级取 `Rand(10,100)`（10～99）；减法要求 `a>=b`，除法要求 `a/b` 是整数（用 `int(a/b) != a/b` 判断），不满足就重新取数。每题 10 分，最后输出总分。样例输入中 `8` 是非法难度、`k` 是非法运算符，程序各提示一次后读到 1 和 `+`；10 个答案中第 4 个和第 10 个错误，得分 80。

> **易错点**：第一，`a`、`b` 都是 `int`，`a/b` 本身就是整数除法，所以 `int(a/b) != (a/b)` 恒为假，根本过滤不掉“除不尽”的除法题；若要按题意只出整除题，应改为 `if (a % b != 0) continue;`（并先保证 `b != 0`）。第二，当 `w==1` 时 `Rand(0,10)` 可能返回 0；如果 `op=='/'` 且 `b==0`，`int(a/b)` 会除零，参考程序没有防护。样例只用 `+`，所以这两处问题没有暴露。

### 4. 勒让德多项式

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
#include<iostream>
#include<iomanip>
using namespace std;
double p( double x,int n );

int main()
{
    int n;
    double x;
    while(cin >> x >> n){
         cout << fixed<<setprecision(2)<< p( x,n ) <<endl;
    }
    return 0;
}

double p( double x,int n )
{
   double t1,t2;
   if( n == 0 )
        return 1;
   else
        if( n == 1 )
             return x;
        else
             {
                  t1 = ( 2*n-1 )*p( x,n-1 );
                  t2 = ( n-1 )*p( x,n-2 );
                  return ( t1-t2 )/n;
             }
}
```

> **补充说明**
>
> **解析：** 两个基准情形是 $p_0=1$、$p_1=x$；$n>1$ 时递归求 $p_{n-1}$、$p_{n-2}$，按公式组合。注意 `(t1-t2)/n` 中 `n` 是整数，但 `t1`、`t2` 是 `double`，所以做的是浮点除法。`fixed<<setprecision(2)` 保留两位小数。样例 $x=1.5,n=5$ 得 33.08；$x=3.1,n=4$ 得 368.38。

### 5. 猜数游戏

**原题**　玩家想好一个 1～1000 之内的整数，由计算机来猜。如果计算机猜的数比玩家想的数大，玩家输入 1；如果猜的数比玩家想的数小，玩家输入 -1；猜中时输入 0。程序用二分搜索，每次取可能范围的中间值；初始范围 1～1000，所以先输出 500。

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int guess(int k = 0);
int main()
{
    int answer;
    // 首次猜测，输出 500
    cout << guess() << endl;
    while (true)
    {
         cin >> answer;
         if (answer == 0)
         {
               // 猜中了，结束循环
               break;
         }
         // 根据用户输入继续猜测并输出结果
         cout << guess(answer) << endl;
    }
    return 0;
}
int guess(int k)
{
    static int min = 1;
    static int max = 1000;
    static int g = 500; // 初始猜测值
    switch (k)
    {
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
> **解析：** `min`、`max`、`g` 都是静态变量，跨调用保留。第一次 `guess()` 的参数用默认值 0，不改变范围，计算 `g=(1+1000)/2=500` 并返回。之后每读一个反馈：1 表示猜大了，`max=g-1`；-1 表示猜小了，`min=g+1`；然后重新取中点。猜中时输入 0，`main` 退出。若输入不是 1、-1、0，`default` 直接返回当前 `g`，范围不变。

### 6. 股票一次交易的最大利润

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
         minPrice = minPrice>prices[i] ? prices[i] : minPrice;
         maxPro = maxPro> (prices[i] - minPrice) ? maxPro : (prices[i]-minPrice);
    }
    return maxPro;
}
int main()
{
    int x[7];
    while (cin >> x[0] >> x[1] >> x[2] >> x[3] >> x[4] >> x[5] >> x[6])
    {
         cout << maxProfit(x) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> **解析：** 只允许一次买卖，所以遍历价格时维护“到目前为止的最低买入价”`minPrice`，并用当前价格减去 `minPrice` 更新最大利润 `maxPro`。这样一次遍历就能保证卖出日在买入日之后。样例第一条 `7 1 3 5 6 4 1`：最低价 1，之后最高价 6，利润 5；第二条最低 3、最高 12，利润 9；第三条最低 4、最高 7，利润 3；第四条最低 2、最高 8，利润 6。

> **易错点**：输入格式有一处不一致：样例第一行的 `4` 应是样例个数 $N$，题目也说“输入包含多个样例 N”；但参考程序没有读取 $N$，而是每 7 个整数直接处理一个样例。若把样例首行 `4` 原样输入，程序会把它当成第一个价格，导致后面错位（实测输出 5、11、20、7）；若评测数据不含 $N$（从 `7 1 3 ...` 开始），程序输出才与样例一致（5、9、3、6）。按题面应先读 $N$，再循环 $N$ 次，每次读 7 个价格。这里保留原参考程序并指出问题。

### 7. 组合数（多文件）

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
int Fabricate( int m,int n );
int Multi( int m, int n );
#endif
```

```cpp
// main.cpp
#include<iostream>
using namespace std;
#include "Fabricate.h"
int main()
{
    int m ,n;
    cout << "input m and n:";
    cin >> m >> n;
    cout << "Fabricate(" << m << "," << n << ")=" << Fabricate( m, n ) << endl;
     return 0;
}
```

```cpp
// Fabricate.cpp
#include "Fabricate.h"
int Fabricate( int m, int n )
{
    return Multi( m, m-n + 1 ) / Multi( n, 1 );
}
```

```cpp
// Multi.cpp
int Multi( int m, int n )
{
    int i, t = 1;
    for( i=n; i<=m; i++ )
    t = t * i;
    return t;
}
```

> **补充说明**
>
> **解析：** `Multi(m,n)` 返回 $m\times(m-1)\times\cdots\times n$。`Fabricate(m,n)` 用 $\frac{m(m-1)\cdots(m-n+1)}{n!}$ 计算 $C_m^n$：分子是 $P(m,n)$，分母是 $n!$，两者相除正好是组合数。头文件用 `#ifndef/#define/#endif` 防止重复包含，`main.cpp` 和 `Fabricate.cpp` 都包含它。

> **关键结论**：样例 `15 12` 的正确结果是 455。参考程序会先计算分子 $\dfrac{15!}{3!}=217\,945\,728\,000$，在 32 位 `int` 中发生有符号溢出，程序行为未定义。利用 $C_m^n=C_m^{m-n}$，先取 `n = min(n, m - n)`，该组样例就只需计算 $\dfrac{15\times14\times13}{3\times2\times1}$。更大的输入还须检查中间运算和最终结果是否超出类型范围。

### 8. 美素数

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
#include<iostream>
#include<cmath>
using namespace std;

int prime(int x)
{
    if (x == 1)return 0;
    int i, k = sqrt((double)x);
    for (i = 2; i <= k; i++)if (x%i == 0)return 0;
    return 1;
}
int b_prime(int x)
{
    int y = 0;
    if (!prime(x))return 0;
    while (x)
    {
          y += (x % 10);
          x /= 10;
    }
    if (!prime(y))return 0;
    return 1;
}
int main()
{
    int T, L, R, s, i, t;
    cin >> T;
    t = T;
    while (T--)
    {
         s = 0;
         cin>>L>>R;
         for (i = L; i <= R; i++)
         {
              if (b_prime(i))s++;
         }
         cout<<"Case #"<<t-T<<": "<<s<<endl;
    }
    return 0;
}
```

> **补充说明**
>
> **解析：** `prime(x)` 用试除法判断素数：1 不是素数；从 2 试到 $\lfloor\sqrt{x}\rfloor$，发现因子就返回 0。`b_prime(x)` 先判断 `x` 本身，再逐位求数字和 `y`，判断 `y` 是否素数；`x` 是值传递，函数内修改不影响调用者。`main` 读 `T`，用 `t=T` 保存总数，`while(T--)` 处理每组，`Case #` 后面的编号是 `t-T`，从 1 开始。

> **理解关键**：按最大约束 $T=10000$、$R=10^6$，每组都从 $L$ 扫到 $R$ 并逐个试除，最坏约 $10^{10}$ 次判断，可能超时。更稳的做法是先筛出 $10^6$ 以内的素数，再预处理“美素数”的前缀和，每组用前缀和 $O(1)$ 查询。参考程序是直观写法，适合小数据。

### 9. 各位数字不重复的整数个数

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
int permutation(int n, int r)
// 计算排列组合数 P(n, r) = n * (n - 1) * ... * (n - r + 1)
{
    if (r == 0)
    {
          return 1;
    }
    else {
          return n * permutation(n - 1, r - 1);
    }
}
int countNumbersWithUniqueDigits(int n) {
    // 计算每个数字长度下排列组合数的累加和
    int sum = 1;
    if (n > 0)
    {
         int end = (n > 10) ? 10 : n;
         for (int i = 0; i < end; i++)
         {
              sum += 9 * permutation(9, i);
         }
    }
    return sum;
}
int main()
{
    int n;
    while (cin >> n) {
         cout << countNumbersWithUniqueDigits(n) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> **解析：** 按位数统计。`sum` 先计 1 个数：0。对于长度为 `i+1` 的数：第一位可取 1～9，共 9 种；后面 `i` 位从剩下的 9 个数字（包括 0）中依次选，方案数是 $P(9,i)$；所以长度为 `i+1` 的贡献是 $9\times P(9,i)$。`i` 从 0 到 `end-1`，`end=min(n,10)`，因为超过 10 位必然有重复数字。`n=1`：1+9=10；`n=2`：1+9+81=91。

> **理解关键**：题面写“0 到 $10^n$ 之间”，参考程序按标准的 $[0,10^n)$ 计数（即小于 $10^n$）。对 `n=1`、`n=2` 的样例两种理解结果相同；`n=0` 时程序返回 1（只计 0）。

### 10. 字典序第 k 个数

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

int numbersBeginWith(int n, int prefix) // 返回多少个数字以前缀开始并在 N 内
{
    int fac = 1;
    int count = 0;
    for (int digit = 1; digit <= 9; digit++) {
         int min = prefix*fac;
         int max = prefix*fac + fac - 1;
         if (n < min)
              break;
         else if (min <= n && n <= max) {
              count += (n - min + 1);
              break;
         }
         else
              count += fac;
         fac *= 10;
    }
    return count;
}
int findKthNumber(int n, int k, int start = 0) {
     if (k > 0) {
          for (int i = (start == 0) ? 1 : 0; i <= 9; i++) { // 追加 0-9 到前缀
               int count = numbersBeginWith(n, 10 * start + i);
               if (k <= count) // 如果 k <= count，则答案以前缀开头
                     return findKthNumber(n, k - 1, 10 * start + i);
               k -= count; // 如果答案不以前缀开头，则删除以此前缀开头的所有数字
          }
     }
     return start;
}

int main()
{
    int n, k;
    while (cin >> n >> k)
    {
         cout << findKthNumber(n, k, 0) << endl;
    }
    return 0;
}
```

> **补充说明**
>
> **解析：** 把 1～n 按字典序看成一棵前缀树：根下是 1～9，每个结点下接 0～9。`numbersBeginWith(n,prefix)` 统计以 `prefix` 为前缀、且不超过 `n` 的整数个数：按位数从短到长，`fac` 是当前位的权值，区间 `[prefix*fac, prefix*fac+fac-1]` 是该前缀在这一层的完整范围；若 `n` 小于区间左端，后面的更长数字也不会存在，直接 `break`；若 `n` 落在区间内，只取到 `n`，加 `n-min+1` 后结束；否则整层有 `fac` 个数，继续下一层。`findKthNumber` 从最高层开始，依次尝试每个前缀：如果 `k` 不超过该前缀子树的个数，说明答案在这个子树里，递归时 `k-1` 跳过前缀本身；否则 `k` 减去整个子树，试下一个前缀。`k` 是 1 起的序号。样例 `18 5`：字典序前几个是 1、10、11、12、13，第 5 个是 13。

## 小结

> **补充说明**
>
> 习题 4 的主线是函数：原型与定义、参数传递、默认参数、重载、作用域与存储期、递归，以及多文件组织和头文件保护。选择题主要考语法细节；读程序题要关注局部变量是否每次调用重新初始化、静态变量是否跨调用保留、默认参数如何从右向左匹配；程序填空题集中在递归的基准情形和递归步；程序设计题则把函数复用到数学公式、随机数、二分搜索、动态规划和前缀统计等问题中。参考程序中几处与样例不一致的地方（组合数溢出、股票输入中的 N、除零边界）已在对应题目中标明，复习时既要会写直观版本，也要知道这些边界为什么需要处理。

---
slug: "18-final-review-exercise-3"
title: "总复习（一）· 习题 3（流程控制）"
summary: "36 道题，复习条件分支、循环和流程跳转，附参考代码、运行结果和逐题解析。"
updatedAt: "2026-12-14"
content_type: "reference"
group: "homework"
displayNumber: "13"
tags: ["C++", "流程控制"]
sources: [{"kind": "article", "title": "习题 3 原题与参考答案", "url": "https://drive.google.com/file/d/1e8u4H6DJFBNEGT4PHWX6_WeFzXTn9_8n/view?usp=drivesdk"}]
---

本篇复习分支、循环与流程跳转。逐题附参考答案和解析，题面与参考程序的差异见对应题目。原资料中的题面、答案与程序保持原样；后写的解析和差异说明放在引用块中。

## 一、选择题（15 题）

**答案速查**

| 题号 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 答案 | D | C | B | D | D | B | B | B | A | C | A | B | A | D | C |

### 1. 使 `i` 变成 1 的语句

**原题**　已知 `int i=0, x=1, y=0;`，下列选项中，使 `i` 的值变成 1 的语句是（D）。

```cpp
// A
if( x ) { if(y) i=1; else i=0; }
// B
if( x ) { if(y) i=1; } else i=0;
// C
if( x ) i=0; else { if(y) i=1; }
// D
if( x ) i=1; else { if(y) i=0; }
```

> **补充说明**
>
> **答案：D。** `x = 1` 为真，D 直接执行 `i=1`，不再看 `else`。A 中 `x` 为真，进入外层后 `y = 0` 为假，执行内层 `else` 得 `i=0`；B 中 `x` 为真，内层 `if(y)` 不成立，什么也不做，`i` 仍为 0；C 中 `x` 为真，执行 `i=0`。

### 2. 分段函数的正确表示

**原题**　设有函数关系为

$$
y=\begin{cases}
-1, & x<0,\\
0, & x=0,\\
1, & x>0,
\end{cases}
$$

下列选项中，能正确表示上述关系的是（C）。

```cpp
// A
y = 1;
if( x >= 0 )
    if( x == 0 ) y = 0;
    else y = -1;

// B
y = -1;
if( x != 0 )
    if( x > 0 ) y = 1;
    else y = 0        // 原卷此处缺分号

// C
if( x <= 0 )
    if( x < 0 ) y = -1;
    else y = 0;
else y = 1;

// D
y = -1;
if( x <= 0 )
    if( x < 0 ) y = -1;
    else y = 0;
```

> **补充说明**
>
> **答案：C。** C 先判断 `x <= 0`：其中 `x < 0` 时 `y=-1`，否则（即 `x==0`）`y=0`；`x > 0` 时走外层 `else`，`y=1`，三个分支都正确。A 在 `x > 0` 时会进入 `if(x>=0)`，内层 `x==0` 为假，执行 `else y=-1`，把正数区间的值弄错。B 在 `x == 0` 时 `x != 0` 为假，`y` 保持 -1，错误；而且原卷这行 `else y = 0` 缺分号，本身也编译不过。D 在 `x > 0` 时外层条件不成立，`y` 保持 -1，错误。

### 3. `switch` 的贯穿

**原题**　设 `i=2`，执行下列语句后 `i` 的值为（B）。

```cpp
switch( i )
{ case 1 : i ++;
  case 2 : i --;
  case 3 : ++ i; break;
  case 4 : -- i;
  default : i ++;
}
```

- A. 1
- B. 2
- C. 3
- D. 4

> **补充说明**
>
> **答案：B。** `i=2` 从 `case 2` 进入：`i--` 使 `i=1`；没有 `break`，继续执行 `case 3` 的 `++i`，`i=2`；遇到 `break` 退出。后面的 `case 4`、`default` 不再执行。

### 4. 字符 `switch` 的贯穿

**原题**　执行下列语句后，输出结果为（D）。

```cpp
char ch='A';
switch( ch )
{ case 'A' : ch++;
  case 'B' : ch++;
  case 'C' : ch++;
}
cout<<ch<<endl;
```

- A. A
- B. B
- C. C
- D. D

> **补充说明**
>
> **答案：D。** `ch='A'` 从 `case 'A'` 进入，连续执行三次 `ch++`：`A→B→C→D`。三个分支都没有 `break`，所以会一直贯穿到 `case 'C'` 的语句结束。

### 5. `while` 的循环次数

**原题**　已知 `int i=0, x=0;`，下面 `while` 语句循环次数为（D）。

```cpp
while( !x && i< 3 )    { x++; i++; }
```

- A. 4
- B. 3
- C. 2
- D. 1

> **补充说明**
>
> **答案：D。** 第一次判断：`!x` 为真，`i<3` 为真，进入循环，`x` 变为 1、`i` 变为 1。第二次判断：`!x` 为假，整个条件为假，循环结束。因此只执行 1 次。

### 6. `do-while` 的循环次数

**原题**　已知 `int i=3;`，下面 `do-while` 语句循环次数为（B）。

```cpp
do { i--; cout<<i<<endl; }while( i!= 1);
```

- A. 1
- B. 2
- C. 3
- D. 无限

> **补充说明**
>
> **答案：B。** 第一次：`i` 从 3 减到 2，输出 2；`2 != 1` 为真，继续。第二次：`i` 从 2 减到 1，输出 1；`1 != 1` 为假，结束。共 2 次。

### 7. `for` 条件中的赋值

**原题**　下面 `for` 语句执行时的循环次数为（B）。

```cpp
int i, j;
for ( i=0, j=5; i=j; )
{ cout<<i<<j<< endl; i++; j--; }
```

- A. 0
- B. 5
- C. 10
- D. 无限

> **补充说明**
>
> **答案：B。** 循环条件是赋值表达式 `i=j`，它的值是赋给 `i` 的 `j` 的值。`j` 依次为 5、4、3、2、1 时条件为真，共 5 次；`j` 变为 0 时 `i=0`，条件为假，循环结束。

### 8. 死循环

**原题**　以下程序段形成死循环的是（B）。

```cpp
// A
int x; for( x=0; x<3; ) { x++; };
// B
int k = 0; do { ++k; } while( k>=0 );
// C
int a=5; while( a ) { a--; };
// D
int i=3; for(; i; i -- );
```

> **补充说明**
>
> **答案：B。** B 中 `k` 从 0 开始不断自增，`k>=0` 始终为真（直到有符号整数溢出；溢出本身是未定义行为，不能依赖它结束循环），所以实际是死循环。A 的 `x` 从 0 增到 3 后结束；C 的 `a` 从 5 减到 0 后结束；D 的 `i` 从 3 减到 0 后结束。

### 9. 嵌套循环中的 `continue`

**原题**　执行以下程序段后，`x` 的值是（A）。

```cpp
int i, j, x = 0;
for( i=0; i<=3; i++ )
{ x++;
     for( j=0; j<=3; j++ )
     { if( j ) continue;
          x++;
     }
}
```

- A. 8
- B. 12
- C. 14
- D. 16

> **补充说明**
>
> **答案：A。** 外层每轮先 `x++` 一次；内层 `j=0` 时 `if(j)` 为假，执行一次 `x++`；`j=1,2,3` 时 `continue` 跳过。因此外层每轮 `x` 增加 2，共 4 轮，`x=8`。

### 10. 输出 3 的倍数

**原题**　有语句

```cpp
for( int i=1; i<=10; i++)
    if(!(i%3)) cout<<i<< " ";
```

输出结果是（C）。

- A. 1 2 3
- B. 1 2 4 5
- C. 3 6 9
- D. 4 5 6

> **补充说明**
>
> **答案：C。** `i%3` 为 0 时 `!(i%3)` 为真，输出 `i`。1 到 10 中 3 的倍数是 3、6、9。

### 11. `while(i--)` 与奇偶累加

**原题**　有语句

```cpp
int i=5, sum=0;
while(i--) { sum+=i%2; }
```

循环结束后，`sum` 的值等于（A）。

- A. 2
- B. 3
- C. 4
- D. 5

> **补充说明**
>
> **答案：A。** `i--` 先用 `i` 的值判断，再自减。循环体中 `i` 依次为 4、3、2、1、0，`i%2` 依次为 0、1、0、1、0，累加得 2。注意 `i=0` 时 `while(i--)` 判断为假，循环体不会以 `i=-1` 执行。

### 12. `while(a-b)` 的循环次数

**原题**　有语句

```cpp
int a=5, b=1;
while(a-b)    { a--; b++; }
```

循环体执行的次数是（B）。

- A. 1
- B. 2
- C. 3
- D. 4

> **补充说明**
>
> **答案：B。** 第一次：`5-1=4` 为真，`a=4,b=2`；第二次：`4-2=2` 为真，`a=3,b=3`；第三次判断 `3-3=0` 为假，结束。共 2 次。

### 13. `break` 的作用

**原题**　以下程序段输出结果是（A）。

```cpp
int i,n=0;
for(i=0; i<10; i++)
{ if( i%3 ) break;
     n++;
}
cout<<n<<endl;
```

- A. 1
- B. 2
- C. 3
- D. 4

> **补充说明**
>
> **答案：A。** `i=0` 时 `0%3=0`，不 `break`，`n` 变为 1；`i=1` 时 `1%3=1`，执行 `break`，循环结束。输出 1。

### 14. `continue` 的作用

**原题**　以下程序段输出结果是（D）。

```cpp
int i,n=0;
for(i=0; i<10; i++)
{ if( i%3 ) continue;
     n++;
}
cout<<n<<endl;
```

- A. 1
- B. 2
- C. 3
- D. 4

> **补充说明**
>
> **答案：D。** `i%3` 非 0 时跳过本轮，只有 `i=0,3,6,9` 时执行 `n++`，共 4 次。

### 15. `goto` 跳出循环

**原题**　以下程序段输出结果是（C）。

```cpp
int i,n=0;
for(i=0; i<10; i++)
{ if( i>2 ) goto out;
     n++;
}
out: cout<<n<<endl;
```

- A. 1
- B. 2
- C. 3
- D. 4

> **补充说明**
>
> **答案：C。** `i=0,1,2` 时 `i>2` 为假，`n` 累加到 3；`i=3` 时 `i>2` 为真，跳到 `out`，循环终止。输出 3。

## 二、写出程序的运行结果（7 题）

> **补充说明**
>
> 本节各题的「输出」为原资料纸面运行结果的转录，保留原文；各题解析为补充说明。

### 1. 嵌套 `if` 与 `else` 的配对

```cpp
#include<iostream>
using namespace std;
int main()
{ int a,b,c,d,x;
    a = c = 0; b = 1; d = 20;
    if( a )
         d = d-10;
    else
         if( !b )
              if( !c )
                   x = 15;
              else x = 25;
    cout << d << endl;
}
```

**输出：**

```text
20
```

> **补充说明**
>
> **解析：** `a=0`，外层 `if(a)` 为假，走 `else`；`b=1`，`!b` 为假，内层 `if(!b)` 不成立，后面的 `if(!c)` 整体不执行。`d` 保持 20。`x` 没有被赋值，但也没有输出，所以不影响结果。

### 2. 嵌套 `switch` 与贯穿

```cpp
#include<iostream>
using namespace std;
int main()
{ int a = 0, b = 1;
    switch( a )
    { case 0:
           switch( b )
           { case 0 : cout<<"a="<<a<<" b="<<b<<endl; break;
                case 1 : cout<<"a="<<a<<" b="<<b<<endl; break;
           }
       case 1:
           a++; b++; cout<<"a="<<a<<" b="<<b<<endl;
    }
}
```

**输出：**

```text
a=0 b=1
a=1 b=2
```

> **补充说明**
>
> **解析：** 外层 `a=0` 进入 `case 0`，内层 `b=1` 进入 `case 1`，输出 `a=0 b=1`，内层 `break` 只跳出内层 `switch`。外层 `case 0` 没有 `break`，继续贯穿到 `case 1`，执行 `a++`、`b++`，此时 `a=1,b=2`，再输出 `a=1 b=2`。

### 3. `++i` 与 `continue`

```cpp
#include<iostream>
using namespace std;
int main()
{
    int i = 1;
    while( i<=10 )
    { if( ++i % 3 != 1 )
               continue;
        else
               cout << i << endl;
    }
}
```

**输出：**

```text
4
7
10
```

> **补充说明**
>
> **解析：** 每次先 `++i`，再判断 `%3`。`i` 从 2 开始：2%3=2、3%3=0 时 `continue`；4%3=1 时输出 4；5、6 继续跳过；7 输出；8、9 跳过；10 输出。之后 `i` 变为 11，`while` 条件 `11<=10` 为假，结束。

### 4. `do-while` 中的 `break`

```cpp
#include<iostream>
using namespace std;
int main()
{ int i = 0, j = 5;
    do
    {  i++; j--;
       if ( i>3 ) break;
    } while ( j>0 );
    cout << "i=" << i << endl << "j=" << j << endl;
}
```

**输出：**

```text
i=4
j=1
```

> **补充说明**
>
> **解析：** 每轮 `i` 加 1、`j` 减 1：`(1,4)`、`(2,3)`、`(3,2)`、`(4,1)`；第四轮 `i=4>3`，执行 `break`，不再判断 `while(j>0)`。此时 `i=4,j=1`。

### 5. `for` 的双向逼近

```cpp
#include<iostream>
using namespace std;
int main()
{ int i, j;
    for( i=1, j=5; i<j; i++ )
          j--;
    cout<<i<<'\t'<<j<<endl;
}
```

**输出：**

```text
3	3
```

> **补充说明**
>
> **解析：** `i` 从 1 递增，`j` 从 5 递减：`(1,5)→(2,4)→(3,3)`；此时 `i<j` 为假，循环结束。输出 3 和 3，中间是一个制表符。

### 6. `switch` 与 `default`

```cpp
#include<iostream>
using namespace std;
int main()
{ int i, s = 0;
    for( i=0; i<5; i++ )
    switch( i )
    { case 0: s += i; break;
        case 1: s += i; break;
        case 2: s += i; break;
        default: s += 2;
    }
    cout<<"s="<<s<<endl;
}
```

**输出：**

```text
s=7
```

> **补充说明**
>
> **解析：** `i=0,1,2` 分别执行 `s += i`，累加 0+1+2=3；`i=3,4` 走 `default`，各加 2，共加 4，最后 `s=7`。

### 7. 嵌套循环中的 `continue`

```cpp
#include<iostream>
using namespace std;
int main()
{ int i, j, x = 0;
    for( i=0; i<=3; i++ )
    { x++;
        for( j=0; j<=3; j++ )
        { if( j % 2 )
                   continue;
               x++;
        }
        x++;
    }
    cout << "x=" << x << endl;
}
```

**输出：**

```text
x=16
```

> **补充说明**
>
> **解析：** 外层每轮先 `x++`；内层 `j=0,2` 时 `j%2==0`，各执行一次 `x++`（共 2 次），`j=1,3` 时 `continue`；内层结束后再 `x++`。所以外层每轮 `x` 增加 1+2+1=4，共 4 轮，`x=16`。

## 三、程序填空（4 题）

### 1. 判断三角形类型

**原题**　输入三角形的三条边，判别它们能否形成三角形；若能，判断是等边、等腰还是一般三角形。三次运行情况如下：

```text
a, b, c = 3 4 5
一般三角形！
a, b, c = 3 3 3
等边三角形！
a, b, c = 3 4 4
等腰三角形！
```

```cpp
#include<iostream>
using namespace std;
int main(){
    double a, b, c;
    cout << "a, b, c = ";
    cin >> a >> b >> c;
    if ( ____(1)____ ){ // a+b > c && b+c > a && c+a > b
         if ( ____(2)____ )   // a == b && b == c
              cout << "等边三角形！" << endl;
         else
              if ( ____(3)____ ) // a == b || a == c || b == c
                    cout << "等腰三角形！" << endl;
              else
                    cout << "一般三角形！" << endl;
    }
    else
         cout << "不能形成三角形！" << endl;
}
```

**答案：**

1. `a+b > c && b+c > a && c+a > b`
2. `a == b && b == c`
3. `a == b || a == c || b == c`

> **补充说明**
>
> **解析：** 三条边能构成三角形的充要条件是任意两边之和大于第三边，三个不等式必须同时成立，所以用 `&&` 连接。等边要求三边都相等；等腰只要求至少两边相等，所以用 `||`。判断顺序很重要：先判断等边，再判断等腰，否则等边会被误判为等腰。

> **易错点**：这里用 `==` 直接比较 `double`。对于输入的小数，浮点误差可能让本应相等的边判不相等；教材例题为简化用精确比较，工程代码通常用 `fabs(a-b) < eps`。

### 2. 百分制转五级分制

**原题**　输入百分制成绩，转换成五级分制并显示。转换关系为：A（优秀）90～100，B（良好）80～89，C（中等）70～79，D（合格）60～69，E（不合格）0～59。

```cpp
#include<iostream>
using namespace std;
int main(){
    double score; char grade;
    cout << "score=";
    cin >> score;
    if ( ____(1)____ )          // score >= 0 && score <= 100
      {
         switch ( ____(2)____ )         // int( score ) /10
         { case    10:
            case    9: grade = 'a'; break;
            case    8: grade = 'b'; break;
            case    7: grade = 'c'; break;
            case    6: grade = 'd'; break;
            case    5:   case      4:     case 3:
            case    2:   case      1:     case 0: grade = 'e'; break;
         }
      }
    else{
           cout <<"数据输入错误！"<< endl;
           goto end;
       }
    cout << grade << endl;
    end: ;
}
```

**答案：**

1. `score >= 0 && score <= 100`
2. `int(score) / 10`

> **补充说明**
>
> **解析：** 先用范围检查过滤非法成绩。`int(score) / 10` 取整数部分再除以 10：100 得 10，90～99 得 9，80～89 得 8，……，60～69 得 6，0～59 得 0～5。`case 10` 没有语句，直接贯穿到 `case 9`，所以 100 分也归为 `'a'`。`case 5` 到 `case 0` 共用 `'e'`。`goto end` 跳过下面的输出；`grade` 在非法输入时未初始化，但因为跳过了 `cout << grade`，不会被使用。

> **关键结论**：`score=59.9` 时 `int(59.9)/10 = 5`，归为 E；`score=60` 时得 6，归为 D；`score=100` 时得 10，贯穿到 9，归为 A。

### 3. 100～200 之间满足三个余数条件的数

**原题**　找出 100～200 之间满足“用 3 除余 2、用 5 除余 3、用 7 除余 2”的所有整数。

```cpp
#include<iostream>
using namespace std;
int main()
{
    int i;
       for( i=100; ____(1)____ ; i++ ) { // i<=200
           if ( ____(2)____ )  // ( i % 3 == 2) && ( i % 5 == 3 ) && ( i % 7 == 2 )
             cout << i << endl;
         }
}
```

**答案：**

1. `i <= 200`
2. `(i % 3 == 2) && (i % 5 == 3) && (i % 7 == 2)`

> **补充说明**
>
> **解析：** 循环从 100 开始，条件是 `i <= 200`。三个余数条件必须同时满足，用 `&&` 连接。满足条件的数构成一个模 105 的同余类：最小的正整数解是 23，之后每加 105 得到一个解；在 100～200 中只有 `23 + 105 = 128`，所以程序输出 128。

### 4. 打印字符金字塔

**原题**　下面程序的一次运行结果如下，请填空。输入 `5` 和 `$` 时输出：

```text
5
$
    $
   $$$
  $$$$$
 $$$$$$$
$$$$$$$$$
```

```cpp
#include<iostream>
using namespace std;
int main(){
     int i, j, k, n;
     char ch;
     cin >> n;
     cin >> ch;
     for (i = 1; ____(1)____ ; i++){      // i<=n
           for (k = 1; ____(2)____ ; k++) cout << " "; // k<=n-i
           for (j = 1; ____(3)____ ; j++) cout << ch; // j<=2*i-1
           cout << endl;
     }
}
```

**答案：**

1. `i <= n`
2. `k <= n - i`
3. `j <= 2 * i - 1`

> **补充说明**
>
> **解析：** 第 `i` 行先打印 `n-i` 个空格，再打印 `2i-1` 个字符，最后换行；`i` 从 1 到 `n`。以 `n=5` 为例，第 1 行 4 个空格、1 个 `$`；第 5 行 0 个空格、9 个 `$`。

## 四、程序设计题（10 题）

### 1. 三个整数排序

**原题**　输入三个整数，按从小到大的顺序输出。输入用空格分开；输出用制表符分开。

```text
样例输入：90 88 95
样例输出：88	90	95
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
int a, b, c, t;
while(cin >> a >> b >> c) {
      if(a>b) { t=a; a=b; b=t; }
      if(a>c) { t=a; a=c; c=t; }
      if(b>c) { t=b; b=c; c=t; }
      cout<< a << '\t'<< b << '\t' << c << endl;
  }
}
```

> **补充说明**
>
> **解析：** 三次比较交换：先保证 `a<=b`，再保证 `a<=c`，最后保证 `b<=c`。三步之后 `a<=b<=c`。`while(cin >> a >> b >> c)` 支持多组输入，直到读不到三个数为止。
>
> 样例输出的各列之间是制表符。

### 2. 剪刀、石头、布

**原题**　模拟剪刀、石头、布游戏。甲方和乙方从键盘输入 `s`（剪刀）、`r`（石头）或 `p`（布）。双方输入正确时输出“甲方胜”“乙方胜”或“平局”；否则输出“甲方输入错”或“乙方输入错”。

```text
样例输入：s r
样例输出：乙方胜
样例输入：s a
样例输出：乙方输入错
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
    char first, second;
    while (cin >> first >> second) {
          switch (first)
          {
          case 's':
                switch (second) {
                case 's': cout << "平局" << endl; break;
                case 'r': cout << "乙方胜" << endl; break;
                case 'p': cout << "甲方胜" << endl; break;
                default: cout << "乙方输入错" << endl; break;
                }
                break;
           case 'r':
                switch (second) {
                case 's': cout << "甲方胜" << endl; break;
                case 'r': cout << "平局" << endl; break;
                case 'p': cout << "乙方胜" << endl; break;
                default: cout << "乙方输入错" << endl; break;
                }
                break;
           case 'p':
                switch (second) {
                case 's': cout << "乙方胜" << endl; break;
                case 'r': cout << "甲方胜" << endl; break;
                case 'p': cout << "平局" << endl; break;
                default: cout << "乙方输入错" << endl; break;
                }
                break;
           default: cout << "甲方输入错" << endl;
           }
       }
}
```

> **补充说明**
>
> **解析：** 外层 `switch` 按甲方的输入分支，内层 `switch` 按乙方的输入分支。规则是：剪刀胜布，石头胜剪刀，布胜石头。内层 `default` 处理乙方输入非法；外层 `default` 处理甲方输入非法，此时不再看乙方。样例 `s r`：甲方剪刀、乙方石头，乙方胜；`s a`：甲方合法，乙方非法，输出“乙方输入错”。

### 3. 今天是星期二，n 天后是星期几

**原题**　已知今天是星期二，问 `n` 天后是星期几（`n>=0`）？输出 `Monday`、`Tuesday`、`Wednesday`、`Thursday`、`Friday`、`Saturday` 或 `Sunday`。

```text
样例输入：5
样例输出：Sunday
```

**参考程序：**

```cpp
#include <iostream>
#include <string>
using namespace std;
int main() {
    int n;
    while (cin >> n) {
          int todayIndex = 2; // 今天是星期二，对应索引 2
          // 计算 n 天后的星期索引
          int futureIndex = (todayIndex + n) % 7;
          switch (futureIndex) {
          case 0: cout << "Sunday"; break;
          case 1: cout << "Monday"; break;
          case 2: cout << "Tuesday"; break;
          case 3: cout << "Wednesday"; break;
          case 4: cout << "Thursday"; break;
          case 5: cout << "Friday"; break;
          case 6: cout << "Saturday"; break;
          default: cout << "输入无效!\n"; break;
          }
    }
}
```

> **补充说明**
>
> **解析：** 把星期日编为 0、星期一为 1、……、星期六为 6，则星期二为 2。`(2+n) % 7` 得到 `n` 天后的索引；`n=5` 时 `(2+5)%7=0`，对应 Sunday。`while(cin>>n)` 支持多组输入。原题文字里把 `Saturday` 拼成了 `Ssturday`，参考程序用的是正确拼写 `Saturday`。

> **理解关键**：原参考答案在 `switch` 后没有单独输出换行；若多组输入希望各自成行，可在 `switch` 后补 `cout << endl;`。当前代码保持原样。

### 4. 1～256 的进制对照表

**原题**　输出一张表，内容是 1～256 范围内每个十进制数对应的二进制、八进制和十六进制形式。第 1 行是标题，用制表符整齐格式显示。

```text
decimal	 binary	octal	hexadecimal
1	1		1	1
2	10		2	2
3	11		3	3
...
```

**参考程序：**

```cpp
#include<iostream>
#include<iomanip>
using namespace std;
int main()
{
    int i, k, t, m;
    cout << "decimal\t binary\toctal\thexadecimal\n";
    for (i = 1; i <= 256; i++)
    {
           cout << dec << i << "\t";
           t = i;
           m = 0;                               // 标志，判断是否输出 1
           for (k = 256; k >= 1; k /= 2)             // 从最高位开始处理
           {
                  if (t >= k)
                  {
                         cout << 1;                  // 填写 1
                         t = t - k;                  // 等待处理的剩余数
                         m = 1;                      // 记录输出了最高位的 1
                  }
                  else
                         if (m) cout << 0;           // 如果已经输出 1，就输出有效的 0
           }
           if (i < 128)        cout << '\t';            // 格式调整
           cout << "\t" << oct << i << "\t" << hex << i << endl;
    }
}
```

> **补充说明**
>
> **解析：** 二进制部分不用库函数，而是从权值 256、128、…、1 依次试探：`t >= k` 就输出 1 并从 `t` 中减去 `k`；否则在已经输出过最高位 1 的前提下补 0。`m` 用来跳过前导零，例如 3 只输出 `11`，而不是 8 个前导零。八进制和十六进制用 `oct`、`hex` 操纵符输出；`if (i < 128)` 多补一个制表符，是为了让位数不同的数在终端里对齐。十进制用 `dec` 恢复，避免 `hex`/`oct` 的状态影响下一轮。
>
> 样例表中各列之间是制表符。

### 5. 整数的所有素数因子

**原题**　输入一个整数，输出该整数的所有素数因子。

```text
样例输入：120
样例输出：2	2	2	3	5
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
    int m, i;
    while (cin >> m) {
          i = 2;
          while (i <= m)
                if (m % i == 0)
                {
                      cout << i << '\t';
                      m = m / i;
                }
                else i++;
          cout << endl;
    }
}
```

> **补充说明**
>
> **解析：** 从最小的素数 2 开始试除。如果 `i` 能整除 `m`，输出 `i`，并把 `m` 除以 `i`；**不增加 `i`**，这样同一个因子会重复输出，直到除尽。例如 120：输出 2 后 `m=60`，再输出 2 后 `m=30`，再输出 2 后 `m=15`；2 不能整除 15，`i` 增到 3，输出 3，`m=5`；最后输出 5。因为每次都从最小的因子开始除，输出的因子一定是素数，不需要单独判断素数。
>
> 样例输出的各项之间是制表符。

### 6. 水仙花数

**原题**　求 `m～n` 之间的水仙花数。所谓水仙花数，是指一个三位数，它的每位数字的立方之和等于该数。例如 $153=1^3+5^3+3^3$，所以 153 是水仙花数；又如 $1634=1^4+6^4+3^4+4^4$，所以 1634 也是水仙花数。

```text
样例输入：100 999
样例输出：153 370 371 407   // 每个输出项占 5 个字符宽
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
     int m, n,sum,temp;
     int i, a;
     while(cin>>m>>n){
            if (m > n) { i = m; m = n; n = i; }
            for (i = m; i <=n; i++){
                  sum = 0;
                  temp = i;
                  while (temp) {
                        a = temp % 10;
                        sum += a * a * a;
                        temp = temp / 10;
                  }
                  if (i==sum)
                        cout << i << endl;
            }
     }
}
```

> **补充说明**
>
> **解析：** 先保证 `m<=n`，然后逐个检查。内层 `while(temp)` 取出每一位数字 `a`，累加 `a*a*a`，再把 `temp` 除以 10。最后若 `i == sum`，说明是水仙花数。样例范围内得到 153、370、371、407。

> **易错点**：
>
> 1. 参考程序用 `cout << i << endl;` 每个数占一行，而样例输出写的是同一行、每项占 5 个字符宽。若严格按样例格式，应改成 `cout << setw(5) << i;`，循环结束后再换行（需要 `<iomanip>`）。原答案的代码与样例格式不一致，这里保留原代码并说明。
> 2. 题面把 1634 也举成“水仙花数”，但 1634 是**四位数**，其各位数字的**四次方**之和才等于自身；参考程序固定累加三次方，因此不会输出 1634。按“三位数、立方和”的定义，程序是对的；1634 的例子与定义/代码不一致，属于题面瑕疵。

### 7. 完数

**原题**　求数 `m` 以内的所有完数。完数等于它的所有真因子之和，即只累加小于自身的正因子。例如 $6=1+2+3$，所以 6 为完数。

```text
样例输入：50
样例输出：6 28   // 输出项之间用一个空格隔开
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main(){
     int m;
     int i, j, s;
     while (cin >> m) {
            for (i = 1; i <= m; i++){
                  s = 0;
                  for (j = 1; j < i; j++)
                         if (i % j == 0) s = s + j;
                  if (i == s)
                         cout << i << endl;
            }
     }
}
```

> **补充说明**
>
> **解析：** 对每个 `i`，枚举 `1` 到 `i-1` 的因子并累加到 `s`，若 `s == i` 就是完数。50 以内有 6（1+2+3）和 28（1+2+4+7+14）。

> **易错点**：样例输出把 6 和 28 写在同一行、用空格隔开；参考程序用 `cout << i << endl;` 每个数一行。两者格式不一致。若按样例，应改为 `cout << i << " ";`，全部输出后再换行。这里保留原参考程序，仅指出差异。

### 8. 空心正方形

**原题**　读入一个正方形的边长（1～20），打印一个由星号和空格组成的空心正方形。

```text
样例输入：5
样例输出：
* * * * *
*       *
*       *
*       *
* * * * *
```

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
     int i, j, n;
     while(cin >> n){
            for (i = 1; i <= n; i++){
                  for (j = 1; j <= n; j++)
                        if (i == 1 || i == n || j == 1 || j == n)
                               cout << "* ";
                        else cout << " ";
                  cout << endl;
            }
     }
}
```

> **补充说明**
>
> **解析：** 用 `i` 表示行、`j` 表示列。第一行、最后一行、第一列、最后一列打印 `"* "`，其余位置打印 `" "`，思路是“边框画星、内部留空”。

> **易错点**：边框单元占两个字符（`"* "`），内部单元只占一个空格，所以右侧边框会比顶行向左缩进。按原参考程序运行 `n=5`，输出实际是：
>
> ```text
> * * * * *
> *    *
> *    *
> *    *
> * * * * *
> ```
>
> 第二行的右星在第 6 列，而顶行最后一颗星在第 9 列，并没有形成样例中右边界对齐的空心正方形。若严格按样例，内部应输出两个空格（`else cout << "  ";`），或统一用固定宽度输出每个格子。这里保留原参考程序，并指出这个对齐问题；另外每行末尾会多一个空格，若要求严格无尾随空格还需额外判断。

### 9. 解 XYZ + YZZ = 532

**原题**　已知 `XYZ + YZZ = 532`，其中 X、Y、Z 为数字，编写程序求出 X、Y、Z 的值。

**参考程序：**

```cpp
#include<iostream>
using namespace std;
int main()
{
    int x, y, z, i;
    for (x = 1; x <= 9; x++)
          for (y = 1; y <= 9; y++)
                for (z = 0; z <= 9; z++)
                {
                      i = 100 * x + 10 * y + z + 100 * y + 10 * z + z;
                      if (i == 532)
                             cout << "x=" << x << '\t' << "y=" << y << '\t' << "z=" << z << endl;
                }
}
```

> **补充说明**
>
> **解析：** `XYZ` 的值是 `100x+10y+z`，`YZZ` 的值是 `100y+10z+z`，两者相加得 `100x+110y+12z`。枚举 `x,y=1..9`（首位不能为 0）、`z=0..9`，找到满足等式的组合。解为 `x=3, y=2, z=1`：`321 + 211 = 532`。

### 10. 六位整数加密

**原题**　输入一个 6 位整数的明码，按以下方法加密：先将每位数字替换成它与 7 相加之和再用 10 求模的结果；然后逆置；最后输出密码。若输入不是 6 位数，则显示“输入错误”后退出程序。

```text
样例输入：200911
样例输出：886997
样例输入：234
样例输出：输入错误
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

int main() {
     int plainNumber;
     while (cin >> plainNumber) {

         // 验证输入是否为 6 位数
         if(! (plainNumber >= 100000 && plainNumber <= 999999) ){
               cout << "输入错误" << endl;
               continue;
         }
         int temp = plainNumber;
         int T,cipher = 0;
         while (temp) {
               T = temp % 10;
               cipher *= 10;
               T = (T + 7) % 10;//将每位数字替换成它与 7 相加之和再用 10 求模的结果
               cipher += T;
               temp = temp / 10;
         }
         cout << cipher << endl;
    }
}
```

> **补充说明**
>
> **解析：** 循环从最低位开始取数字 `T`，先 `cipher *= 10` 给新数字腾出个位，再 `T = (T+7)%10`，最后 `cipher += T`。因为从低位到高位处理、每次把已有结果左移一位，所以同时完成了“逐位加密”和“逆置”。以 200911 为例：各位加密后是 9、7、7、6、8、8，逆置后应为 886779。

> **关键结论**：原资料有一处矛盾。按题面规则和上面的参考程序计算，`200911` 的密文是 **886779**；PDF 样例输出写的是 **886997**。两者不一致，且 886997 不能由题面规则得到。复习时以题面规则和程序逻辑为准，即 886779；若考试卷面坚持样例，应向老师确认。另有两点：题面说非法输入“退出程序”，参考程序用的是 `continue`，会继续读下一组输入；以及以 0 开头的 6 位数字无法用 `int` 保留前导 0，这类输入会被当成不足 6 位而判错。

## 小结

> **补充说明**
>
> 习题 3 的重点是流程控制：`if` 与 `else` 的配对、`switch` 的贯穿、`while`/`do-while`/`for` 的循环次数、`break` 与 `continue` 的区别，以及 `goto` 跳出多层循环。读程序结果时，建议在纸上列出每一轮关键变量的值，特别注意前置/后置自增、赋值表达式作为条件、以及循环体是否为空语句。程序设计题的参考程序大多采用“枚举 + 试除”的直观写法；遇到题面样例与参考程序格式或结果不一致的地方，本文已逐处标明，复习时优先理解算法本身。

---
slug: "22-final-review-exercise-5"
title: "总复习（一）· 习题 5（数组、指针与动态存储）"
summary: "53 道题，复习一维与二维数组、指针运算、字符串、引用传参、函数指针与动态数组，附参考答案和逐题解析。"
updatedAt: "2026-12-23"
content_type: "reference"
group: "homework"
displayNumber: "17"
tags: ["C++", "数组", "指针"]
sources: [{"kind": "article", "title": "习题 5参考答案.pdf", "url": "https://drive.google.com/file/d/1p35Yqd7ZJHHn8JpZ3t_yGO5KvlayxLcy/view?usp=drivesdk"}]
---

本篇复习数组与指针：从一维、二维数组的初始化与指针访问，到引用传参、字符数组、函数指针与动态存储。原资料中的题面、教师答案与程序保持原样；后写的解析、边界说明和原参考答案中的差异放在引用块中。

## 一、选择题（27 题）

**答案速查**

| 题号 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | B | C | A | C | D | A | B | C | C | B | B | B | A | A | C | A | B | A | D | C | A | D | C | B | D | B | D |

### 1. 一维数组 `d[10]` 的叙述

**原题**　有数组定义 `double d[10];` 以下叙述不正确的是（B）。

- A. 数组 d 有 10 个元素
- B. 数组 d 的最后一个元素是 d[10]
- C. 数组 d 的第一个元素 `*d`
- D. 数组 d 的字节数是 `sizeof(double)*10`

> **补充说明**
>
> **答案：B。** 长度为 10 的数组下标从 0 到 9，最后一个元素是 `d[9]`，`d[10]` 已越界。数组名 `d` 在大多数表达式中退化为指向首元素的指针，因此 `*d` 就是 `d[0]`；整个数组占用的字节数为元素个数乘单个元素的 `sizeof`，即 `sizeof(double) * 10`。

### 2. 一维数组的定义

**原题**　以下对一维数组 a 的定义正确的是（C）。

- A. `int n = 5, a[n];`
- B. `int a(5);`
- C. `const int N = 5; int a[N];`
- D. `int n; cin>>n; int a[n];`

> **补充说明**
>
> **答案：C。** 数组长度必须是编译期可确定的整型常量表达式，`const int N = 5;` 定义的 `N` 是常量表达式，可作为长度。
>
> A 中 `n` 是普通变量且与数组声明写在同一语句中；D 的 `n` 在运行时才读入，属于变长数组（VLA），不是标准 C++ 的合法数组定义。B 的圆括号写法是把 `a` 声明成函数或非法初始化，定义数组要用方括号。

### 3. 不合法的数组初始化

**原题**　下列数组定义语句中，不合法的是（A）。

- A. `int a[3] = { 0, 1, 2, 3 };`
- B. `int a[] = { 0, 1, 2 };`
- C. `int a[3] = { 0, 1, 2 };`
- D. `int a[3] = { 0 };`

> **补充说明**
>
> **答案：A。** A 声明只有 3 个元素却给出了 4 个初值，初始化项个数超过数组长度，编译报错。B 由初值个数自动推导长度为 3；C 恰好 3 项；D 只初始化首元素为 0，其余元素自动补 0，三者都合法。

### 4. 不能表示数组元素的表达式

**原题**　已知 `int a[10] = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 }, *p = a;` 以下不能表示数组 a 中元素的表达式是（C）。

- A. `*a`
- B. `*p`
- C. `a`
- D. `a[p-a]`

> **补充说明**
>
> **答案：C。** 数组名 `a` 代表整个数组的首地址，在 `cout` 中会输出地址，不是某个元素值。`*a` 等价于 `a[0]`；`p` 与 `a` 都指向首元素，`*p` 也是 `a[0]`；`p - a` 为 0，故 `a[p - a]` 为 `a[0]`。

### 5. 值为 0 的指针表达式

**原题**　已知 `int a[] = { 0, 2, 4, 6, 8, 10 }, *p = a + 1;` 其值等于 0 的表达式是（D）。

- A. `*(p++)`
- B. `*(++p)`
- C. `*(p--)`
- D. `*(--p)`

> **补充说明**
>
> **答案：D。** 初始 `p = a + 1`，指向 `a[1] = 2`。`--p` 先让 `p` 退回到 `a`，再取值得到 `a[0] = 0`。
>
> A 先取 `p` 当前指向的 2 再后移；B 先前进到 `a[2]` 得到 4；C 先取当前的 2 再后退。

### 6. 长度为 10 的整型指针数组

**原题**　说明一个长度为 10 的数组，元素类型为整型指针的正确语句是（A）。

- A. `int *pary[10];`
- B. `int (*pary)[10];`
- C. `int *pary(10);`
- D. `int **pary[10];`

> **补充说明**
>
> **答案：A。** `[]` 的优先级高于 `*`，`int *pary[10];` 表示 `pary` 是含 10 个元素的数组，每个元素类型为 `int *`。B 中 `(*pary)` 先结合，表示“指向含 10 个 int 的数组的指针”；C 把 `pary` 声明成了指针且用整数初始化，非法；D 的元素类型是 `int **`，多了一层。

### 7. 指针数组输出 `a+b+c`

**原题**　有以下语句，则能够输出 a+b+c 的值的语句是（B）。

```cpp
int a = 1, b = 2, c = 3;
int *pary[3] = { &a, &b, &c };
```

- A. `cout<<(pary[0]+pary[1]+pary[2]);`
- B. `cout<<(*pary[0]+*pary[1]+*pary[2]);`
- C. `cout<<(pary[1]+pary[2]+pary[3]);`
- D. `cout<<(*pary[1]+*pary[2]+*pary[3]);`

> **补充说明**
>
> **答案：B。** `pary[0]`、`pary[1]`、`pary[2]` 分别是指向 a、b、c 的指针，先解引用 `*` 取出 1、2、3 再相加得 6。
>
> A 直接把三个指针相加，不是数值之和且不同对象间指针相加没有意义；C、D 使用了下标 3，而数组只有下标 0～2。

### 8. 二维数组的错误初始化

**原题**　以下不能对二维数组 a 进行正确初始化的语句是（C）。

- A. `int a[2][3] = { 0 };`
- B. `int a[][3] = { { 0, 1 }, { 0 } };`
- C. `int a[2][3] = { { 0, 1 }, { 2, 3 }, { 4, 5 } };`
- D. `int a[][3] = { 0, 1, 2, 3, 4, 5 };`

> **补充说明**
>
> **答案：C。** C 的第一维长度只有 2，却给出了 3 组行初值，初始化项超过行数，编译报错。A 只把第一个元素初始化为 0，其余补 0；B 第一维由两行初值推导为 2，每行不足 3 个补 0；D 按行优先填满 6 个元素，第一维自动推导为 2。

### 9. 二维数组部分初始化的取值

**原题**　已知 `int a[][3] = { { 0, 1 }, { 2, 3, 4 }, { 5, 6 }, { 7 } };` 则 `a[2][1]` 的值是（C）。

- A. 0
- B. 2
- C. 6
- D. 7

> **补充说明**
>
> **答案：C。** 未写出的元素自动补 0，展开后矩阵为
>
> | 行 | 第 0 列 | 第 1 列 | 第 2 列 |
> | --- | --- | --- | --- |
> | 0 | 0 | 1 | 0 |
> | 1 | 2 | 3 | 4 |
> | 2 | 5 | 6 | 0 |
> | 3 | 7 | 0 | 0 |
>
> 第 2 行第 1 列为 6。

### 10. 二维数组元素 5 的访问

**原题**　有语句 `int ary[3][3]={1,4,9,2,5,6,4,3,1};` 能够输出数值 5 的语句是（B）。

- A. `cout<<ary[2][2];`
- B. `cout<<*(*ary+4);`
- C. `cout<<*(ary+4);`
- D. `cout<<*(ary[0]+5);`

> **补充说明**
>
> **答案：B。** 按行优先展开，`{1,4,9,2,5,6,4,3,1}` 中的 5 位于扁平下标 4（第 1 行第 1 列）。`*ary` 是第 0 行首元素指针，`+4` 后指向该连续存储的第 4 个元素，解引用得到 5。
>
> 更规范的写法是 `*(*(ary + 1) + 1)` 或 `ary[1][1]`。A 得 1；C 的 `ary + 4` 已指向第 4 行（越界），解引用类型也不同；D 得扁平下标 5 的元素 6。

### 11. 不能表示 `a[2][1]` 地址的表达式

**原题**　已知 `int a[3][3] = { 1, 2, 3, 4, 5, 6, 7, 8, 9 };` 以下不能表示数组元素 `a[2][1]` 的地址是（B）。

- A. `&a[2][1]`
- B. `*(a[2] + 1)`
- C. `a[2] + 1`
- D. `*(a + 2) + 1`

> **补充说明**
>
> **答案：B。** `a[2]` 是第 2 行首元素地址（`int *`），再 `+1` 得到 `&a[2][1]`，但前面加了 `*` 解引用，结果变成元素值 8，不是地址。
>
> A 直接取地址；C `a[2] + 1` 即 `&a[2][1]`；D 中 `*(a + 2)` 等价于 `a[2]`，再加 1 同样是 `&a[2][1]`。

### 12. 二维数组与指针的正确赋值（`int *p`）

**原题**　有以下说明语句，则正确的赋值语句是（B）。

```cpp
int a[5][5];
int *p, **q;
```

- A. `p=a;`
- B. `p=*a;`
- C. `q=a;`
- D. `q=*a;`

> **补充说明**
>
> **答案：B。** 二维数组名 `a` 退化为指向第 0 行（`int[5]`）的指针，类型为 `int (*)[5]`，不能直接赋给 `int *p`。`*a` 等价于 `a[0]`，退化为指向 `a[0][0]` 的 `int *`，与 `p` 类型匹配。
>
> `q` 是二级指针 `int **`，`a` 与 `*a` 都不是 `int **`，故 C、D 均不匹配。

### 13. 二维数组与指针的正确赋值（`p` 与 `q`）

**原题**　有以下说明语句，则正确的赋值语句是（A）。

```cpp
int a[5][5];
int *p, **q;
```

- A. `p=a[0];`
- B. `p=&a[0];`
- C. `q=a[0];`
- D. `q=&a[0][0];`

> **补充说明**
>
> **答案：A。** `a[0]` 是第 0 行的数组名，退化为 `int *`，可直接赋给 `p`。B 的 `&a[0]` 类型是 `int (*)[5]`；C 的 `a[0]` 是 `int *` 不能赋给 `int **`；D 的 `&a[0][0]` 是 `int *`，同样不是二级指针。

### 14. 数组名作为函数实参

**原题**　若用数组名作为调用函数的实参，则传递给形参的是（A）。

- A. 数组存储首地址
- B. 数组的第一个元素值
- C. 数组中全部元素的值
- D. 数组元素的个数

> **补充说明**
>
> **答案：A。** 数组名作实参时退化为指向首元素的指针，传递的是首地址；形参即使写成 `int x[10]` 也会被调整成 `int *x`。函数内通过该地址访问原数组，并不会复制整个数组，也不会自动传递长度。

### 15. 形参 `sizeof(x)` 的值

**原题**　有说明语句：`int a[10];` 及函数：

```cpp
int fun(int x[10], int n) {
    return sizeof(x);
}
```

则语句 `cout<<fun(a,10)<<endl;` 的显示结果是（C）。

- A. 40
- B. 10
- C. 4
- D. 0

> **补充说明**
>
> **答案：C。** 形参 `int x[10]` 在函数形参表中会被调整成指针 `int *x`，`sizeof(x)` 计算的是指针大小，不是整个数组的 40 字节。原资料按 32 位编译环境给出指针大小 4；在 64 位编译环境下指针大小为 8，会输出 8，但考点始终是“形参数组名是指针”。

### 16. 一维数组传参的正确调用

**原题**　有以下说明语句，则调用函数的正确语句是（A）。

```cpp
int a[10];
void fun(int *, int n);
```

- A. `fun(a, 10);`
- B. `fun(a[0], 10);`
- C. `fun(*a, 10);`
- D. `fun(&a, 10);`

> **补充说明**
>
> **答案：A。** `a` 退化为指向 `a[0]` 的 `int *`，与首形参匹配。B 的 `a[0]`、C 的 `*a` 都是 `int` 值；D 的 `&a` 是 `int (*)[10]`。

### 17. 二维数组首行传参

**原题**　有以下说明语句，则调用函数的正确语句是（B）。

```cpp
int b[4][5];
void fun(int *, int n);
```

- A. `fun(b, 20);`
- B. `fun(b[0], 20);`
- C. `fun(b[0][0], 20);`
- D. `fun(&b, 20);`

> **补充说明**
>
> **答案：B。** `b[0]` 是第 0 行名，退化为 `int *`，把二维数组当作连续的 20 个 int 传入时可匹配。A 的 `b` 类型为 `int (*)[5]`；C 是 `int` 值；D 的 `&b` 是 `int (*)[4][5]`。

### 18. 二维数组传参的正确调用

**原题**　有以下说明语句，则调用函数的正确语句是（A）。

```cpp
int x[4][5];
void fun(int y[4][5], int m, int n);
```

- A. `fun(x, 4, 5);`
- B. `fun(*x, 4, 5);`
- C. `fun(x[0], 4, 5);`
- D. `fun(&x, 4, 5);`

> **补充说明**
>
> **答案：A。** `fun` 的形参 `int y[4][5]` 实际被调整为指向含 5 个 int 的数组的指针 `int (*)[5]`；`x` 的类型正是 `int (*)[5]`，直接匹配。B 的 `*x` 与 C 的 `x[0]` 都是 `int *`；D 的 `&x` 是 `int (*)[4][5]`。

### 19. 动态申请单个整型变量

**原题**　以下建立动态存储的语句正确的是（D）。

- A. `int p=new int;`
- B. `int p=new (10);`
- C. `int *p(10);`
- D. `int *p=new int(10);`

> **补充说明**
>
> **答案：D。** `new int(10)` 在堆上分配一个 int 并初始化为 10，返回 `int *` 赋给指针 `p`。A、B 左边是 `int` 而不是指针，类型不匹配且 B 语法不合法；C 试图用整数 10 直接初始化指针，非法。

### 20. 动态申请整型数组

**原题**　以下建立动态存储的语句正确的是（C）。

- A. `int p=new int[];`
- B. `int p=new [10];`
- C. `int *p=new int[10];`
- D. `int *p[10]=new int;`

> **补充说明**
>
> **答案：C。** 动态数组用 `new 类型[长度]`，返回指向首元素的指针。A 缺少长度，B 缺少元素类型，D 左边是含 10 个指针的数组，右边只 `new` 了单个 `int`，类型和数量都不匹配。

### 21. 释放动态数组

**原题**　有说明语句，则释放动态数组的正确语句是（A）。

```cpp
int *p = new int[10];
```

- A. `delete []p;`
- B. `delete p[]`
- C. `delete int[]p`
- D. `delete p int[10]`

> **补充说明**
>
> **答案：A。** 用 `new[]` 分配的数组必须用 `delete[]` 释放，`[]` 写在 `delete` 与指针之间（两者之间可有空格）。B、C、D 的语法均错误。不匹配 `new[]` 与 `delete[]` 可能造成未定义行为。

### 22. 访问动态数组元素

**原题**　有说明语句，则访问动态数组元素的正确语句是（D）。

```cpp
int *p = new int[10];
```

- A. `int a=p;`
- B. `int a=&p;`
- C. `int* a=p[1]`
- D. `int a=p[1];`

> **补充说明**
>
> **答案：D。** `p` 指向动态数组首元素，可用下标 `p[1]` 取出第二个 int 元素赋值给 `int a`。A 把指针赋给 `int`；B 把二级指针 `int **` 赋给 `int`；`p[1]` 是 `int`，不能赋给 `int *a`，故 C 也错。

### 23. 字符串指针数组的输出

**原题**　已知 `char *a[] = { "fortran", " basic", "pascal", "java", "c++" };` 则 `cout<<a[3];` 的显示结果是（C）。

- A. `t`
- B. 一个地址值
- C. `java`
- D. `javac++`

> **补充说明**
>
> **答案：C。** `a` 是字符指针数组，每个元素指向一个字符串字面量；`a[3]` 指向 `"java"` 的首字符。`cout` 输出 `char *` 时按 C 字符串一直打印到 `'\0'`，因此输出 `java`。A 是 `a[3][3]` 的结果；B 是输出 `a` 或 `&a[3]` 等指针值时的效果；D 越界访问。

### 24. 解引用字符指针

**原题**　设有 `char *s="ABCDE";` 则 `cout<<*(s+1)<<endl;` 输出结果是（B）。

- A. A
- B. B
- C. ABCD
- D. BCD

> **补充说明**
>
> **答案：B。** `s + 1` 指向第二个字符 `'B'`，前面的 `*` 解引用得到单个字符 `'B'`。

### 25. 输出字符指针指向的子串

**原题**　设有 `char *s="ABCDE";` 则 `cout<<(s+1)<<endl;` 输出结果是（D）。

- A. A
- B. B
- C. ABCD
- D. BCDE

> **补充说明**
>
> **答案：D。** 本式没有 `*`，`s + 1` 仍是指向 `'B'` 的 `char *`，`cout` 把该地址当作 C 字符串首地址，从 `'B'` 连续输出到结束符，得到 `BCDE`。

### 26. `strlen` 的长度

**原题**　设有 `char *s="ABCDE";` 则 `cout<<strlen(s)<<endl;` 输出结果是（B）。

- A. 6
- B. 5
- C. 4
- D. 1

> **补充说明**
>
> **答案：B。** C 风格字符串以 `'\0'` 结束，`strlen(s)` 统计结束符之前的字符个数，`"ABCDE"` 共 5 个字符；`'\0'` 不计入，也不包含在字符串内容长度内。

### 27. 判断两个字符串是否相等

**原题**　设 `char *s1, *s2;` 分别指向两个字符串，可以判断字符串 s1 和 s2 是否相等的表达式为（D）。

- A. `s1=s2`
- B. `s1==s2`
- C. `strcpy(s1,s2)==0`
- D. `strcmp(s1,s2)==0`

> **补充说明**
>
> **答案：D。** `strcmp(s1, s2)` 按字典序逐字符比较内容，两个字符串相等时返回 0。`s1 == s2` 比较的是两个指针是否指向同一地址，而不是内容；`s1 = s2` 是赋值；`strcpy` 返回复制后目标串的首地址，不是比较结果，且其返回值不能与内容是否相等挂钩。

## 二、写出程序的运行结果（11 题）

### 1. 引用、指针与指针的引用

```cpp
#include<iostream>
using namespace std;

int main() {
    double d1 = 3.14, d2 = 2;
    double & r_d1 = d1;
    double * p_d1 = &d1, * p_d2 = &d2;
    *p_d1 = *p_d1 * *p_d2;
    double *& rt = p_d2;
    *rt = 10;
    cout << "r_d1=" << r_d1 << "\t*p_d2=" << *p_d2 << "\n*p_d2=" << *p_d2 << "\t*rt=" << *rt << endl;
}
```

**输出（各项之间的空白为制表符）：**

```text
r_d1=6.28	*p_d2=10
*p_d2=10	*rt=10
```

> **补充说明**
>
> `r_d1` 是 `d1` 的引用，`p_d1` 指向 `d1`，`p_d2` 指向 `d2`。语句 `*p_d1 = *p_d1 * *p_d2;` 用 `d1 * d2` 的结果写回 `d1`，即 $3.14 \times 2 = 6.28$。`double *& rt = p_d2;` 是“指针的引用”，`rt` 与 `p_d2` 是同一个指针变量；`*rt = 10;` 把 10 写入 `d2`。因此 `r_d1` 为 6.28，`*p_d2` 和 `*rt` 都是 10，程序又连续输出了两次 `*p_d2`。

![d1 与 d2 通过引用和指针被别名访问：p_d1 将 d1 改为 6.28，起指针引用作用的 rt 将 d2 改为 10](/images/cpp1223/cpp1223-22-ii01-alias-pointers-v2.svg)

### 2. 引用形参、指针形参与指针引用形参

```cpp
#include<iostream>
using namespace std;

void func(int &, int *, int *&);

int main() {
    int a = 2, b = 5;
    int &c = a;
    int *p = &a, *q = &b;
    func(c, q, p);
    cout << "c=" << c << ", p=" << *p << " ,*q=" << *q << endl;
}

void func(int &t1, int *t2, int *& rt) {
    t1 = t1 * 10;
    *t2 = *t2 * 10;
    rt = &t1;
    *rt = *rt * 10;
    cout << "t1=" << t1 << ",*t2=" << *t2 << " ,*rt=" << *rt << endl;
}
```

**输出：**

```text
t1=200,*t2=50 ,*rt=200
c=200, p=200 ,*q=50
```

> **补充说明**
>
> 调用 `func(c, q, p)` 时：`c` 是 `a` 的引用，`t1` 绑定 `a`；`t2` 得到指针 `q` 的副本，仍指向 `b`；`rt` 绑定 `p` 本身，对 `rt` 的修改会直接改变 `p`。
>
> 1. `t1 = t1 * 10` 把 `a` 从 2 改为 20；
> 2. `*t2 = *t2 * 10` 把 `b` 从 5 改为 50；
> 3. `rt = &t1` 把 `p` 写为 `&a`：本例中 `p` 原本就指向 `a`，所以指向没有变化，但这条赋值通过指针引用 `rt` 直接改写了 `main` 中的 `p`；
> 4. `*rt = *rt * 10` 通过 `p` 把 `a` 从 20 改为 200。
>
> 于是函数内输出 `t1=200,*t2=50 ,*rt=200`，回到 `main` 后 `c` 即 `a` 为 200、`*p` 为 200、`*q` 仍为 50。

![三层参数传递关系：t1 引用 a，t2 复制 q 仍指向 b，rt 引用指针 p；四步后 a=200、b=50，p 仍指向 a](/images/cpp1223/cpp1223-22-ii02-ref-pointer-call-v2.svg)

### 3. 值传递、引用传递与指针传递

```cpp
#include<iostream>
using namespace std;

void f1(int x, int& y, int *z) {
    x++;
    y++;
    (*z)++;
}

int main() {
    int i = 1, j = 1, k = 1;
    f1(i, j, &k);
    cout << "i is " << i << endl;
    cout << "j is " << j << endl;
    cout << "k is " << k << endl;
}
```

**输出：**

```text
i is 1
j is 2
k is 2
```

> **补充说明**
>
> 三种形参分别代表三种传递方式：`x` 是值形参，拿到 `i` 的副本，`x++` 后 `x = 2`，离开函数即销毁，`i` 仍为 1；`y` 是引用形参，直接绑定 `j`，`y++` 使 `j` 变为 2；`z` 是指针形参，接收到 `&k`，`(*z)++` 先解引用再自增，使 `k` 变为 2。若把 `(*z)++` 写成 `*z++`，则会先让指针后移再解引用，不仅得不到加一，还会访问越界内存。

### 4. 字符数组的原地改写

```cpp
#include <iostream>
using namespace std;

int main() {
    char s[] = "ababcdc";
    int i;
    char c;
    cout << *s << endl;
    for (i = 1; (c = s[i]) != '\0'; i++) {
        switch (c) {
            case 'a': s[i] = s[i] + 2; break;
            case 'b': s[i] = s[i] + 4; break;
            case 'c': s[i] = s[i] + 1; break;
            case 'd': s[i] = s[i] - 2; break;
        }
    }
    cout << s << endl;
}
```

**输出：**

```text
a
afcfdbd
```

> **补充说明**
>
> 第一条输出 `*s` 只打印首字符 `'a'`。循环从 `s[1]` 开始，`s[0]` 不参与改写；每轮先用 `c = s[i]` 记下原字符，再按字符做 ASCII 码平移：`a → c`（+2）、`b → f`（+4）、`c → d`（+1）、`d → b`（−2）。逐位变化如下：
>
> | 下标 | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
> | --- | --- | --- | --- | --- | --- | --- | --- |
> | 原字符 | a | b | a | b | c | d | c |
> | 新字符 | a | f | c | f | d | b | d |
>
> 因而第二条输出为 `afcfdbd`。

![字符串 ababcdc 原地改写的逐位追踪：首字符 a 不改，其余按 a 加 2、b 加 4、c 加 1、d 减 2 变为 afcfdbd](/images/cpp1223/cpp1223-22-ii04-char-rewrite-v2.svg)

### 5. 指针遍历数组求和

```cpp
#include <iostream>
using namespace std;

int main() {
    int a[9] = { 1, 2, 3, 4, 5, 6, 7, 8, 9 };
    int* p = a, sum = 0;
    for (; p < a + 9; p++)
        if (*p % 2 == 0)
            sum += *p;
    cout << "sum = " << sum << endl;
}
```

**输出：**

```text
sum = 20
```

> **补充说明**
>
> `p` 从 `a` 开始，每轮后移一格，循环条件 `p < a + 9` 保证恰好访问 `a[0]` 到 `a[8]` 九个元素。`*p % 2 == 0` 筛选偶数，累加 $2 + 4 + 6 + 8 = 20$。

### 6. 按副对角线方向填数

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

const int N = 5;

int main() {
    int a[N][N] = { 0 }, i, j, k;
    for (k = 1, i = 0; i < N; i++)
        for (j = i; j >= 0; j--, k++)
            a[j][i - j] = k;
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++)
            cout << setw(3) << a[i][j];
        cout << endl;
    }
}
```

**输出：**

```text
  1  3  6 10 15
  2  5  9 14  0
  4  8 13  0  0
  7 12  0  0  0
 11  0  0  0  0
```

> **补充说明**
>
> 内层循环固定外层 `i` 后让 `j` 从 `i` 递减到 0，写入位置为 `a[j][i - j]`。这些位置满足行号加列号等于 `i`，也就是矩阵的副对角线（从右上方向左下方）上的元素。`i = 0` 填 `a[0][0] = 1`；`i = 1` 填 `a[1][0] = 2`、`a[0][1] = 3`；依此类推，数字 1～15 填满副对角线以上的三角形，其余元素保持初始化时的 0。

![5×5 矩阵按 i=0 到 4 分组填入 1 至 15：固定 i 时沿 r+c=i 从下到上填入连续整数，其余位置为 0](/images/cpp1223/cpp1223-22-ii06-anti-diagonal-fill-v2.svg)

### 7. 两条斜线方向填数

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int a[5][5] = { 0 }, i, j, k;
    for (k = 1, i = 0; i < 5; i++)
        for (j = i; (j <= i + 1) && (j < 5); j++, k++)
            a[i][j] = k;
    for (i = 0; i < 5; i++) {
        for (j = 0; j < 5; j++)
            cout << setw(3) << a[i][j];
        cout << endl;
    }
}
```

**输出：**

```text
  1  2  0  0  0
  0  3  4  0  0
  0  0  5  6  0
  0  0  0  7  8
  0  0  0  0  9
```

> **补充说明**
>
> 外层 `i` 控制行，内层 `j` 只取 `i` 和 `i + 1` 两个列号（最后一行因 `j < 5` 只有一个），因此每行只在主对角线位置填一个数、紧邻其右侧填下一个数：第 0 行 `a[0][0]=1, a[0][1]=2`；第 1 行 `a[1][1]=3, a[1][2]=4`；……；第 4 行只有 `a[4][4]=9`。其余位置保持 0。对比第 6 题：同样用 `k` 递增填数，但 `a[i][j]` 的坐标固定行号、列号向右展开，形成两条相邻斜线，而不是整条副对角线。

![两条斜线填数：第 i 行只在 j=i 与 j=i+1 写入连续值 1 至 9，末行只有 a[4][4]=9](/images/cpp1223/cpp1223-22-ii07-two-diagonals-v2.svg)

### 8. 二维数组传参与行列累加

```cpp
#include <iostream>
using namespace std;

int f(int [][3], int, int);

int main() {
    int a[][3] = { 0, 1, 2, 3, 4, 5, 6, 7, 8 };
    cout << f(a, 3, 3) << endl;
}

int f(int a[][3], int row, int col) {
    int i, j, t = 0, s = 0;
    for (i = 0; i < row; i++) {
        for (j = 0; j < col; j++) {
            a[i][j]++;
            if (j % 2)
                t += a[i][j];
            else
                s = s + a[i][j];
        }
        cout << t << endl;
    }
    return s;
}
```

**输出：**

```text
2
7
15
30
```

> **补充说明**
>
> 关键是 `a[i][j]++` 先把每个元素在原数组上加 1，因此参与累加的不再是 0～8 而是 1～9。按列号奇偶分流：
>
> | 行 i | 自增后的行 | 偶数列累入 `s` | 奇数列累入 `t`（行末输出） |
> | --- | --- | --- | --- |
> | 0 | 1 2 3 | s = 1 + 3 = 4 | t = 2，输出 2 |
> | 1 | 4 5 6 | s = 4 + 6 + 4 = 14 | t = 2 + 5 = 7，输出 7 |
> | 2 | 7 8 9 | s = 14 + 7 + 9 = 30 | t = 7 + 8 = 15，输出 15 |
>
> 函数返回 `s = 30`，由 `main` 中的 `cout` 最后输出。

### 9. 指针引用与 `new` 重新指向

```cpp
#include <iostream>
using namespace std;

void newvar1(int *a1) {
    *a1 *= 20;
    cout << "*a1 = " << *a1 << endl;
}

void newvar2(int *& a2) {
    a2 = new int(10);
    cout << "*a2 = " << *a2 << endl;
}

int main() {
    int a = 9, *p = &a;
    cout << *p << endl;
    newvar1(p);
    cout << *p << endl;
    newvar2(p);
    cout << *p << endl;
}
```

**输出：**

```text
9
*a1 = 180
180
*a2 = 10
10
```

> **补充说明**
>
> 初始 `p` 指向局部变量 `a = 9`。`newvar1(p)` 是指针值传递，形参 `a1` 是 `p` 的副本，仍指向 `a`；`*a1 *= 20` 把 `a` 改为 180，函数内输出 `*a1 = 180`，回到 `main` 后 `*p` 也就是 `a` 输出 180。
>
> `newvar2(p)` 的形参 `int *& a2` 是指针引用，直接绑定 `main` 的 `p`。`a2 = new int(10);` 让 `p` 改指向堆上新分配的、初值为 10 的整型变量，因此函数内和回到 `main` 后都输出 10。原来的局部变量 `a` 仍在栈中但已不被 `p` 指向；程序没有 `delete` 这块 `new int(10)`，运行结束时未释放。

![newvar2 通过指针引用把 p 从局部变量 a=180 改指向堆上的 new int(10)，旧块仍然存在但无指针可达](/images/cpp1223/cpp1223-22-ii09-pointer-rebind-v2.svg)

### 10. 双指针同步遍历并改写字符

```cpp
#include <iostream>
using namespace std;

int main() {
    char s1[] = "element", s2[] = "elephant";
    char *p, *q;
    cout << s1 << endl;
    cout << s2 << endl;
    p = s1;
    q = s2;
    while (*p && *q) {
        if (*p == *q) {
            (*p)--;
            (*q)++;
        }
        p++;
        q++;
    }
    cout << s1 << endl;
    cout << s2 << endl;
}
```

**输出：**

```text
element
elephant
dkdment
fmfphant
```

> **补充说明**
>
> `p`、`q` 分别从 `s1`、`s2` 首字符同步向后走，直到任一字符串结束。只有两串当前位置字符相等时才修改：`(*p)--` 使 `s1` 当前字符 ASCII 码减 1，`(*q)++` 使 `s2` 当前字符加 1，然后两指针一起后移。`element` 与 `elephant` 的前三个字符 `e`、`l`、`e` 分别相同，于是：
>
> - `s1` 第 0～2 位 `e→d`、`l→k`、`e→d`，得到 `dkdment`；
> - `s2` 第 0～2 位 `e→f`、`l→m`、`e→f`，得到 `fmfphant`。
>
> 第 3 位起 `m`/`p`、`e`/`h`、`n`/`a`、`t`/`n` 均不同，保持不变。输出顺序是先打印修改前的两个原串，再打印修改后的两个串。

### 11. 用条件表达式选择较小字符串

```cpp
#include <cstring>
#include <iostream>
using namespace std;

int main() {
    char str[][10] = { "Python", "Java", "C++" }, s[10];
    strcpy_s(s, (strcmp(str[0], str[1]) < 0 ? str[0] : str[1]));
    if (strcmp(str[2], s) < 0)
        strcpy_s(s, str[2]);
    cout << s << endl;
}
```

**输出：**

```text
C++
```

> **补充说明**
>
> `strcmp(x, y)` 按字典序比较两个 C 字符串：前者小于后者返回负数。`"Python"` 与 `"Java"` 比较时首字符 `'P'` > `'J'`，结果为正，条件表达式选 `str[1]`（`"Java"`）复制到 `s`。随后 `"C++"` 与 `"Java"` 比较，`'C'` < `'J'`，`strcmp < 0` 成立，把 `str[2]`（`"C++"`）复制进 `s` 覆盖 `"Java"`，最终输出 `C++`。该程序相当于在三个字符串中选出字典序最小的一个。`strcpy_s` 是 MSVC 提供的更安全复制函数，接收目标数组大小；标准 C++ 通常使用 `strcpy` 或 `std::string`。

## 三、程序填空（4 题）

### 1. 求 5 门课平均成绩

**原题**　以下程序的功能是求 5 门课的平均成绩，输出如下：

```text
76 89 75 94 77
average score is 82.2
```

```cpp
#include<iostream>
using namespace std;

float aver(float a[]) {
    int i;
    float av, s = a[0];
    for (i = 1; i < 5; i++)
        ____(1)____;    // s += a[i]
    av = s / 5;
    return av;
}

int main() {
    float sco[5], av;
    int i;
    cout << "\ninput 5 scores:\n";
    for (i = 0; i < 5; i++)
        cin >> sco[i];
    ____(2)____;        // av = aver(sco)
    cout << "average score is " << av << endl;
}
```

**答案：**

1. `s += a[i]`
2. `av = aver(sco)`

> **补充说明**
>
> `aver` 已把 `s` 初始化为 `a[0]`，循环从下标 1 开始，每轮把 `a[i]` 累加到 `s`（空 1）。循环结束后 `s = 76 + 89 + 75 + 94 + 77 = 411`，`av = 411 / 5 = 82.2`；由于 `s` 是 `float`，除法执行浮点除法。`main` 中需要把数组 `sco` 传给 `aver` 并把返回值赋给 `av`（空 2），才能输出平均成绩。

### 2. 正序与反序连接

**原题**　以下程序的功能是将 s 所指字符串的正序和反序进行连接，形成一个新串放在 t 所指的数组中。例如：当 s 串为 `"ABCD"` 时，则 t 串的内容应为 `"ABCDDCBA"`。

```text
Please enter string S:ABCD

The result is: ABCDDCBA
```

```cpp
#include<iostream>
using namespace std;
#include <string.h>

void fun(char *s, char *t) {
    int i, d;
    d = strlen(s);
    for (i = 0; i < d; i++)
        ____(1)____;        // t[i] = s[i]
    for (i = 0; i < d; i++)
        ____(2)____;        // t[d+i] = s[d-1-i]
    ____(3)____;            // t[i+d] = '\0'
}

int main() {
    char s[100], t[100];
    cout << "\nPlease enter string S:";
    cin.getline(s, sizeof s);
    fun(s, t);
    cout << "\nThe result is: " << t << endl;
}
```

**答案：**

1. `t[i] = s[i]`
2. `t[d + i] = s[d - 1 - i]`
3. `t[i + d] = '\0'`（此时 `i == d`，也可写 `t[2 * d] = '\0'`）

> **补充说明**
>
> 设字符串长度为 `d`。第一个循环把 `s[0..d-1]` 原样复制到 `t[0..d-1]`（空 1）；第二个循环让 `i` 从 0 递增，把 `s[d - 1 - i]` 依次写到 `t[d + i]`，即从 `t[d]` 开始依次填入 `s` 的最后一个字符到第一个字符（空 2）。两个循环结束后 `i == d`，新串共 `2d` 个字符，还需要在 `t[i + d]`（也就是 `t[2d]`）补上字符串结束符 `'\0'`（空 3），否则 `cout` 输出会越界继续读取未初始化内容。对 `"ABCD"` 有 `d = 4`，`t` 前 8 个字符为 `ABCDDCBA`。

### 3. 函数指针实现多功能排序

**原题**　以下程序使用函数指针实现多功能排序，程序输出结果如下图所示。

```text
  12   7  48  78  60  17   8  68  35  73
  78  73  68  60  48  35  17  12   8   7
   7   8  12  17  35  48  60  68  73  78
```

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

typedef bool funtype(int, int);
void selectionSort(int [], const int, funtype *);
bool ascending(int a, int b) { return a < b; }   // 实现升序排序
bool descending(int a, int b) { return a > b; } // 实现降序排序

int main() {
    const int arraySize = 10;
    int counter;
    int a[arraySize] = { 12, 7, 48, 78, 60, 17, 8, 68, 35, 73 };
    for (counter = 0; counter < arraySize; counter++)
        cout << setw(4) << a[counter];
    cout << endl;
    selectionSort(a, arraySize, ascending);   // 升序排序
    selectionSort(a, arraySize, descending);  // 降序排序
}

void selectionSort(int work[], const int size, funtype* compare) {
    int temp;
    for (int i = 1; i < size; i++)     // 冒泡法排序
        for (int j = 0; j < size - i; j++)
            if (____(1)____)           // compare(work[j], work[j+1])
            {
                ____(2)____;           // temp = work[j]
                ____(3)____;           // work[j] = work[j+1]
                ____(4)____;           // work[j+1] = temp
            }
    for (int i = 0; i < size; i++)
        cout << setw(4) << work[i];
    cout << endl;
}
```

**答案：**

1. `compare(work[j], work[j + 1])`
2. `temp = work[j]`
3. `work[j] = work[j + 1]`
4. `work[j + 1] = temp`

> **补充说明**
>
> `funtype` 定义了一种函数类型“接收两个 int、返回 bool”，`funtype *compare` 是指向该类型函数的指针。注意这里 `compare(a, b)` 返回 `true` 的含义不是“a 应排在 b 前”，而是**“a 与 b 需要交换”**。内层若 `compare(work[j], work[j + 1])` 为真，就用空 (2)～(4) 的标准三步交换把相邻两项对调。
>
> 于是函数名与实际效果恰好相反：第一次传入 `ascending`（`a < b`），左项小于右项就交换，会把大的数换到左边，实际得到**降序** `78 73 68 60 48 35 17 12 8 7`；第二次传入 `descending`（`a > b`），左项大于右项就交换，小的数向左移动，实际得到**升序** `7 8 12 17 35 48 60 68 73 78`。这与原图输出的第二、三行顺序完全一致（第二行降序、第三行升序），说明 `main` 中“升序排序／降序排序”的注释和函数名写反了，但程序输出以代码实际行为为准。顺带指出，函数名 `selectionSort` 与注释“冒泡法排序”也不一致，代码执行的是冒泡排序；`setw(4)` 仅对紧随其后的一个输出项生效。
>
> 原资料中 `ascending` 后的块注释排版为 `/ /`，转录时按 `//` 处理。函数指针把“交换判据”参数化，排序框架本身无需改动，这是回调函数与函数指针的典型用途。

### 4. 随机数组降序排列并记录原下标

**原题**　以下程序是对一随机产生的整型数组进行降序排列，并输出该数组元素及其在原数组中的下标。程序的一次运行结果如下图，请将程序补充完整。

```text
10
36   48   79   56   50   42   66   90   18   91
Order1:
    9    7    2    6    3    4    1    5    0    8
   91   90   79   66   56   50   48   42   36   18
```

```cpp
#include<iostream>
#include<cstdlib>
#include<ctime>
#include <iomanip>
using namespace std;

void Sort(int [], int[], int);

int main() {
    int i, n, *p, *q;
    cin >> n;
    p = new int[n];
    ____(1)____;               // q = new int[n]
    srand(int(time(0)));
    for (i = 0; i < 10; i++) {
        p[i] = rand() % 100;
        q[i] = i;
    }
    for (i = 0; i < 10; i++)
        cout << p[i] << " ";
    cout << endl;
    ____(2)____;               // Sort(p, q, n)
    cout << "Order1:" << endl;
    for (i = 0; i < 10; i++)
        cout << setw(5) << q[i];
    cout << endl;
    for (i = 0; i < 10; i++)
        cout << setw(5) << p[i];
    cout << endl;
}

void Sort(int x[], int y[], int n) {
    int max, i, j, t;
    for (i = 0; i < n - 1; i++) {
        t = i;
        for (j = i + 1; j < n; j++)
            if (x[j] > x[t]) ____(3)____;   // t = j
        if (t != i) {
            max = x[i]; x[i] = x[t]; x[t] = max;
            max = y[i]; y[i] = y[t]; y[t] = max;
        }
    }
    return;
}
```

**答案：**

1. `q = new int[n]`
2. `Sort(p, q, n)`
3. `t = j`

> **补充说明**
>
> 程序用两个并行动态数组：`p` 存随机数，`q` 存每个数最初的下标。空 (1) 为 `q` 申请同样大小的空间；空 (2) 调用排序函数，把数值数组、下标数组和长度一起传入；`Sort` 是选择排序，外层固定 `i`，内层从 `i + 1` 起寻找最大值的下标 `t`，遇到 `x[j] > x[t]` 就更新 `t = j`（空 3）。当 `t != i` 时交换 `x[i]` 与 `x[t]`，同时交换 `y[i]` 与 `y[t]`，让原下标跟着数值一起移动，从而排序后还能读出“这个数原来在哪里”。
>
> 以给出的运行结果为例，最大值 91 在原下标 9，90 在原下标 7，79 在原下标 2，……，所以 `q` 输出 `9 7 2 6 3 4 1 5 0 8`，`p` 输出从大到小排列的十个随机数。
>
> **原程序的边界问题**：`main` 中分配和随机填充、输出都固定写成 10 次，没有使用读入的 `n`。当 `n < 10` 时 `p[i]`、`q[i]` 越界写入；只排前 `n` 个却又输出前 10 个，结果会混杂。此外 `p`、`q` 用 `new[]` 分配后没有 `delete[]`。若按题意让数组长度真正由 `n` 控制，应把循环上下界改成 `n` 并在末尾释放；同时 `srand(time(0))` 使每次运行序列不同，上图只是其中一次随机结果。

## 四、程序设计（11 题）

### 1. 按数值降序输出元素及原下标

**原题**　将一组数据从大到小排列后输出，要求显示每个元素及它们在原数组中的下标。

**输入：** 多组测试输入，每组先输入整数 n（n≤20 为数组元素个数），然后输入 n 个数组元素。

**输出：** 每行输出对应组的元素及其在原数组中的下标。其格式为元素 1（空格）下标（空格）。

```text
样例输入：
10 9 5 74 12 34 95 81 20 7 42
3 2 8 5
样例输出：
95 5 81 6 74 2 42 9 34 4 20 7 12 3 9 0 7 8 5 1
8 1 5 2 2 0
```

**参考程序：**

```cpp
#include <iostream>
#include <cmath>
#include <stdio.h>
#include <algorithm>
using namespace std;

typedef struct {
    int a, b;
} node;

bool cmp(node A, node B) {
    return A.a > B.a;
}

int main() {
    int n;
    node K[20];
    while (cin >> n) {
        for (int i = 0; i < 20; i++) {
            K[i].b = i;
        }
        for (int i = 0; i < n; i++) {
            cin >> K[i].a;
        }
        sort(K, K + n, cmp);
        for (int i = 0; i < n; i++) {
            cout << K[i].a << " " << K[i].b;
            if (i != n - 1) cout << " ";
        }
        cout << endl;
    }
}
```

> **补充说明**
>
> 排序会打乱元素位置，若只排数值，原下标就丢失了。因此把“数值 + 原下标”打包成结构体 `node`：`a` 存数值，`b` 存它在原数组中的位置；先把 `K[0..19]` 的 `b` 统一下标为 `0..19`，再读入前 `n` 个数值。排序只按 `A.a > B.a` 比较，即降序；交换结构体时数值和下标一起移动，输出 `K[i].a` 与 `K[i].b` 即可对应。时间复杂度 $O(n \log n)$。
>
> 样例第一组最大数 95 原下标为 5，其次是 81（下标 6）、74（下标 2）等；第二组 `2 8 5` 降序后为 `8（下标 1）、5（下标 2）、2（下标 0）`。若存在相等数值，`cmp` 没有规定并列时的顺序，标准 `sort` 不保证稳定；题目未要求并列规则。

### 2. 合并两个升序数组

**原题**　把两个升序排列的整型数组合并为一个升序数组。设计好算法，以得到较高的运行效率。

**输入：** 第一行给出测试组数 N，然后对于每组分两行分别输入数组 A 和 B。输入格式为：

```text
N
n1 a0 a1 a2……
n2 b0 b1 b2……
……
```

其中 n1、n2 分别为 A 和 B 的大小（≤10），a0～an1 为数组元素。

**输出：** 输出分 N 行，每行输出对应的合并数组 C 的大小及内容，数组元素用空格隔开，每组以换行结束。

```text
样例输入：
2
4 1 2 5 7
8 3 4 8 9 10 11 12 13
6 1 3 5 7 9 11
9 2 4 6 8 10 12 14 16 18
样例输出：
12 1 2 3 4 5 7 8 9 10 11 12 13
15 1 2 3 4 5 6 7 8 9 10 11 12 14 16 18
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

void merge(int a[], int na, int b[], int nb, int c[], int nc) {
    int i, j, k;
    i = j = k = 0;
    while (i < na && j < nb) {
        if (a[i] > b[j]) {              // 当 a[i]>b[j]，把 b[j] 写入数组 c
            c[k] = b[j];
            k++;
            j++;
        } else {                       // 当 a[i]<=b[j]，把 a[i] 写入数组 c
            c[k] = a[i];
            k++;
            i++;
        }
    }
    while (i < na) {
        c[k] = a[i];                   // 把数组 a 的剩余元素写入数组 c
        i++;
        k++;
    }
    while (j < nb) {
        c[k] = b[j];                   // 把数组 b 的剩余元素写入数组 c
        k++;
        j++;
    }
}

int main() {
    int a[10] = {};
    int b[10] = {};
    int c[20] = {};
    int N, n1, n2;
    cin >> N;
    while (N--) {
        cin >> n1;
        for (int i = 0; i < n1; i++) cin >> a[i];
        cin >> n2;
        for (int i = 0; i < n2; i++) cin >> b[i];
        merge(a, n1, b, n2, c, n1 + n2);
        cout << n1 + n2;
        for (int i = 0; i < n1 + n2; i++) {
            cout << " " << c[i];
        }
        cout << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 两个数组已经有序，不需要先合并再排序；用双指针 `i`、`j` 分别指向 `a`、`b` 中待比较的元素，每次把较小者写入 `c[k]` 并推进对应指针。循环结束后必有一个数组先耗尽，把另一个数组剩余部分直接追加到 `c` 末尾即可。每个元素只被移动一次，时间复杂度 $O(n_1 + n_2)$，额外空间 $O(n_1 + n_2)$ 用于输出数组。
>
> 以样例第一组 $A = [1,2,5,7]$、$B = [3,4,8,9,10,11,12,13]$ 为例：先取 1（A）、2（A）、3（B）、4（B）、5（A）、7（A），此时 A 耗尽，剩余 B 的 8、9、10、11、12、13 直接接到末尾，得到 12 个元素。相等时走 `else` 先取 `a[i]`，因此合并是稳定的；原程序注释中“把 b[i] 写入”是笔误，实际代码取的是 `b[j]`。函数形参 `nc` 未被使用，输出长度由主函数用 `n1 + n2` 控制。

![合并两个有序数组的双指针过程：样例 A=[1,2,5,7] 与 B=[3,4,8,9,10,11,12,13] 每次取较小者写入 c，A 用尽后追加 B 的尾部](/images/cpp1223/cpp1223-22-iv02-merge-two-pointers-v2.svg)

### 3. 指针数组输出星期英文

**原题**　输入一个表示星期几的数，然后输出相应的英文单词。要求：使用指针数组实现。

**输入：** 测试分多行，每行输入一个正整数。

**输出：** 每行输出数字对应星期几相应的英文单词，若输入数字不在 1-7 中，则输出 `"input error!"`。

```text
样例输入：
1
3
8
样例输出：
monday
wednesday
input error!
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

int main() {
    char* weekday[7] = {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"};
    int d;
    while (cin >> d) {
        if (d >= 1 && d <= 7)
            cout << *(weekday + d - 1) << endl;
        else
            cout << "input error!" << endl;
    }
    return 0;
}
```

> **补充说明**
>
> `weekday` 是长度为 7 的指针数组，`weekday[0]` 到 `weekday[6]` 分别保存 7 个字符串字面量的首地址。输入 `d` 在 1～7 范围内时，`weekday + d - 1` 指向第 `d` 个指针元素，`*(weekday + d - 1)` 等价于 `weekday[d - 1]`，作为 `char *` 被 `cout` 输出为完整单词；越界输入走 `else` 原样输出 `input error!`。循环 `while (cin >> d)` 支持多行输入直到文件结束，英文单词必须保持全小写。
>
> 在现代 C++ 中字符串字面量类型是 `const char[N]`，直接存入 `char*` 数组属于类型不兼容（g++ 会给出 `-Wwrite-strings` 警告，严格模式或 MSVC 可能报错），更规范的做法是写成 `const char* weekday[7]`。

### 4. 生成方阵、去边框与副对角线和

**原题**　编写以下函数：

（1）在一个二维数组中形成以下形式的 n 阶矩阵：

$$
\begin{pmatrix}
1 & 1 & 1 & 1 & 1\\
2 & 1 & 1 & 1 & 1\\
3 & 2 & 1 & 1 & 1\\
4 & 3 & 2 & 1 & 1\\
5 & 4 & 3 & 2 & 1
\end{pmatrix}
$$

（2）去掉靠边的元素，生成新的 n−2 阶矩阵；
（3）求矩阵主对角线下元素之和；
（4）以方阵形式输出数组。

在 main 函数中调用以上函数进行测试。

**输入：** 多组测试，每行输入矩阵阶数 n。

**输出：** 分别输出 n 阶矩阵，副对角线元素之和，新的 n-2 阶矩阵。输出格式参见样例。

```text
样例输入：
5
样例输出：
1 1 1 1 1
2 1 1 1 1
3 2 1 1 1
4 3 2 1 1
5 4 3 2 1
11
1 1 1
2 1 1
3 2 1
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

void create(int*& app, int n);
void del(int*& app, int*& bpp, int n);
int maindiagonal(int*& app, int n);
void output(int*& app, int);

int main() {
    int* ap = NULL, * bp = NULL, n;
    while (cin >> n) {
        create(ap, n);
        output(ap, n);
        cout << maindiagonal(ap, n) << endl;
        del(ap, bp, n);
        output(bp, n - 2);
    }
}

// 形成 n 阶矩阵函数
void create(int*& app, int n) {
    app = new int[n * n];
    int i, j, k = 0;
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            if (i <= j)
                app[k] = 1;
            else
                app[k] = i - j + 1;
            k++;
        }
    }
}

// 去掉靠边元素生成 n-2 阶矩阵函数
void del(int*& app, int*& bpp, int n) {
    int i, j, k = 0;
    bpp = new int[(n - 2) * (n - 2)];
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            if (i && j && i < n - 1 && j < n - 1) {
                bpp[k] = *(app + i * n + j);
                k++;
            }
        }
    }
}

// 求副对角线元素之和函数
int maindiagonal(int*& app, int n) {
    int i, j, k = 0, sum = 0;
    for (i = 0; i < n; i++) {
        for (j = n - 1; j >= 0; j--) {
            if (i + j == n - 1)
                sum += *(app + i * n + j);
        }
    }
    return sum;
}

// 以方阵的形式输出数组函数
void output(int*& app, int n) {
    int i, j;
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            cout << *(app + i * n + j);
            if (j != n - 1) cout << " ";
        }
        cout << endl;
    }
}
```

> **补充说明**
>
> 虽然题意说“二维数组”，参考程序用一维动态数组按**行优先**展开存储：位置 `(i, j)` 对应 `app[i * n + j]`。生成规则观察行列位置即可：当 `i <= j`（主对角线及其上方）填 1；当 `i > j` 时填 `i - j + 1`，所以第 `i` 行从 `i + 1` 递减到 2 再变为一串 1。例如第 4 行是 `5 4 3 2 1`，符合样例。
>
> `del` 筛出 `i`、`j` 都在 `1..n-2` 范围内的元素，按原顺序紧凑复制到新的 `(n-2)×(n-2)` 数组，从而去掉最外一圈边框；`output` 每行输出后换行、同行元素间加空格。`main` 用 `while (cin >> n)` 支持多组输入。
>
> **题面与代码的差异**：要求（3）写的是“求矩阵主对角线下元素之和”，函数名也是 `maindiagonal`，但实际代码判断 `i + j == n - 1`，求的是**副对角线**元素之和，函数上方注释也写“副对角线”。对样例 $n = 5$，副对角线元素为 `a[0][4]=1, a[1][3]=1, a[2][2]=1, a[3][1]=3, a[4][0]=5`，总和恰为 `11`，与样例输出一致；若真正求主对角线下方元素之和应为 $2 + (3 + 2) + (4 + 3 + 2) + (5 + 4 + 3 + 2) = 30$，不会得到 11。解题时应以样例与输出描述为准，并注意这一命名与题意偏差。
>
> ![5×5 矩阵的副对角线（1、1、1、3、5）之和为 11，去掉最外圈后取出中间 3×3 子矩阵 111/211/321](/images/cpp1223/cpp1223-22-iv04-matrix-strip-v2.svg)
>
> **易错点**：`create` 与 `del` 每次都直接 `new[]`，但没有释放上一轮的 `ap`、`bp`，多组输入会持续泄漏内存；若输入 $n < 3$，`new int[(n - 2) * (n - 2)]` 中 $n = 1$ 会因负负得正分配到 1 个元素、$n = 2$ 分配 0 个元素，随后 `output(bp, n - 2)` 循环上界为负或 0 不输出，逻辑没有实际意义，应约定 $n \ge 3$ 并补上释放。

### 5. 数组最小元素及其下标

**原题**　设计函数求一整型数组的最小元素及其下标。在主函数中定义和初始化该整型数组，调用该函数，并显示最小元素值和下标值。

**输入：** 数组的大小 n，n>=1；然后依次输入数组元素。

**输出：** 该数组最小的元素及其下标。

```text
样例输入：
5
1 2 3 5 6
3
1 -1 9
样例输出：
1 0
-1 1
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

// 函数用于找到数组中的最小元素及其下标
void findMinElementAndIndex(int arr[], int n, int& minValue, int& minIndex) {
    // 初始化最小值为第一个元素，最小值下标为 0
    minValue = arr[0];
    minIndex = 0;
    // 遍历数组寻找最小元素及其下标
    for (int i = 1; i < n; ++i) {
        if (arr[i] < minValue) {
            minValue = arr[i];   // 更新最小值
            minIndex = i;        // 更新最小值下标
        }
    }
}

int main() {
    int n;
    // 使用 while 循环支持多次输入
    while (cin >> n && n >= 1) {  // 确保输入的有效性（n >= 1）
        // 动态分配内存给数组
        int* arr = new int[n];
        // 输入数组元素
        for (int i = 0; i < n; ++i) {
            cin >> arr[i];
        }
        int minValue, minIndex;
        // 调用函数查找最小元素及其下标
        findMinElementAndIndex(arr, n, minValue, minIndex);
        // 输出最小元素及其下标
        cout << minValue << " " << minIndex << endl;
        // 释放动态分配的内存
        delete[] arr;
    }
    return 0;
}
```

> **补充说明**
>
> 函数先假设第一个元素最小，置 `minValue = arr[0]`、`minIndex = 0`，再从下标 1 开始扫描；只有遇到严格更小的 `arr[i] < minValue` 才同时更新最小值和下标。这样只需一次线性扫描（$O(n)$），且数组中有多个相同最小值时会保留**第一次出现**的下标，符合通常的“最小下标”约定。结果通过两个 `int&` 引用形参带回主函数，`main` 用 `while (cin >> n && n >= 1)` 支持多组输入，每组 `new[]` 后 `delete[]`。
>
> 样例第一组 `1 2 3 5 6` 最小值为 1（下标 0）；第二组 `1 -1 9` 扫描到下标 1 时 `-1 < 1` 更新，输出 `-1 1`。

### 6. 有序插入并挤出最大值

**原题**　假设有从小到大排列的一组数据存放在一个数组中，在主函数中从键盘输入一个在该数组的最小值和最大值之间的数，并调用一个函数把输入的数插入到原有的数组中，保持从小到大的顺序，并把最大数挤出。然后在主函数中输出改变后的数组。

**输入：**

- 从键盘接收一个整数 N，表示原有序数组的长度。
- 接收 N 个整数，表示原有序数组的元素，这些元素已经按照从小到大的顺序排列。
- 接收一个整数 X，表示要插入到数组中的数，保证 X 在数组的最小值和最大值之间。

**输出：** 输出改变后的数组，每个元素之间用空格分隔。

```text
样例输入：
5
10 20 30 40 50
25
样例输出：
10 20 25 30 40
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

// 函数用于在数组中插入新元素，并保持从小到大的顺序
void insertAndMaintainOrder(int arr[], int n, int x) {
    // 确保 x 在数组的最小值和最大值之间
    if (x < arr[0] || x > arr[n - 1]) {
        cout << "输入的数字不在数组的最小值和最大值之间" << endl;
        return;
    }
    // 寻找 x 应该插入的位置
    for (int i = 0; i < n; ++i) {
        if (arr[i] >= x) {
            // 移动元素，为新元素腾出空间
            for (int j = n - 1; j > i; --j) {
                arr[j] = arr[j - 1];
            }
            // 插入新元素
            arr[i] = x;
            break;
        }
    }
}

int main() {
    int n;
    cin >> n;
    // 动态分配内存给数组
    int* arr = new int[n + 1];  // 分配多一个位置以方便插入
    // 输入有序数组元素
    for (int i = 0; i < n; ++i) {
        cin >> arr[i];
    }
    // 接收要插入的整数 X
    int x;
    cin >> x;
    // 调用函数插入新元素
    insertAndMaintainOrder(arr, n, x);
    // 输出改变后的数组
    for (int i = 0; i < n; ++i) {
        cout << arr[i] << " ";
    }
    cout << endl;
    // 释放动态分配的内存
    delete[] arr;
    return 0;
}
```

> **补充说明**
>
> `main` 申请的是 `n + 1` 个位置，但数组原有有效元素只有前 `n` 个，第 6 格 `arr[5]` 在插入过程中并未使用。函数从左向右找到第一个满足 `arr[i] >= x` 的位置 `i`；为了把 `x` 插到它前面，需要从末尾 `j = n - 1` 开始倒序把 `arr[j - 1]` 写到 `arr[j]`，一直移到 `j = i + 1`。当 `i < n - 1` 时，下标从 `i` 到 `n - 2` 的元素各右移一格。原来位于 `arr[n - 1]` 的最大值在第一次赋值 `arr[n - 1] = arr[n - 2]` 时就被覆盖丢失，并没有被存入 `arr[n]`；最后令 `arr[i] = x`。因为只输出前 `n` 个元素，最大数自然被“挤出”。
>
> 对样例 `10 20 30 40 50` 插入 25：第一个 `>= 25` 的是下标 2（30）；`j = 4` 时 `arr[4] = arr[3]` 把 40 写入下标 4（覆盖 50），`j = 3` 时 `arr[3] = arr[2]` 把 30 写入下标 3，前 5 项变为 `10 20 30 30 40`；再令 `arr[2] = 25`，前 5 项即 `10 20 25 30 40`，样例输出由此而来。算法时间 $O(n)$，额外空间 $O(1)$。
>
> **细节**：若 `x` 已存在于数组中，`>=` 会把 `x` 插在相同值前，最大值仍会被挤出（例如插入 30 得到 `10 20 30 30 40`）；若 $x$ 等于最大值，结果不变。最大值唯一时，`i = n - 1`，内层循环不执行。若最大值重复，循环只会在这些相同的值之间复制。题目保证 $x$ 在最小与最大值之间，否则函数只打印提示并返回，不会原地修正；另外输出循环每个数后都带一个空格，行末有多余空格，严格比对时需改为仅在元素之间加空格。

![向有序数组 10 20 30 40 50 插入 25：从后往前把 30、40 右移，50 被覆盖挤出，第 6 格空置，前 5 项变为 10 20 25 30 40](/images/cpp1223/cpp1223-22-iv06-insert-shift-v2.svg)

### 7. 动态数组随机赋值并逆置

**原题**　编写程序，按照指定长度生成动态数组，用随机数对数组元素进行赋值，然后逆置该数组元素。例如，数组 A 的初值为 `{6, 3, 7, 8, 2}`，逆置后的值为 `{2, 8, 7, 3, 6}`。要求：输出逆置前、后的数组元素序列。

**输入：** 一个整数 N（1 ≤ N ≤ 5），表示数组长度。

**输出：**

- 第一行为生成的动态数组序列；
- 第二行为逆置后的动态数组序列。

```text
样例输入：
5
样例输出：
89 97 94 39 34
34 39 94 97 89
```

**参考程序：**

```cpp
#include <iostream>
#include <cstdlib>  // 用于 rand() 和 srand()
#include <ctime>    // 用于 time()
using namespace std;

// 打印数组函数
void printArray(const int arr[], int n) {
    for (int i = 0; i < n; ++i) {
        cout << arr[i] << " ";
    }
    cout << endl;
}

// 逆置数组元素
void reverseArray(int arr[], int n) {
    for (int i = 0; i < n / 2; ++i) {
        // 交换 arr[i] 和 arr[n-i-1]
        int temp = arr[i];
        arr[i] = arr[n - i - 1];
        arr[n - i - 1] = temp;
    }
}

int main() {
    int n;
    cin >> n;  // 输入数组长度
    // 动态分配内存给数组
    int* arr = new int[n];
    // 使用当前时间作为种子初始化随机数生成器
    srand(static_cast<unsigned>(time(0)));
    // 生成随机数填充的数组并打印
    for (int i = 0; i < n; ++i) {
        arr[i] = rand() % 100;  // 假设随机数范围是 0 到 99 之间
    }
    printArray(arr, n);  // 输出原始数组
    // 逆置数组元素
    reverseArray(arr, n);
    // 输出逆置后的数组
    printArray(arr, n);
    // 释放动态分配的内存
    delete[] arr;
    return 0;
}
```

> **补充说明**
>
> `reverseArray` 只遍历前 `n / 2` 个位置，把对称位置的 `arr[i]` 与 `arr[n - i - 1]` 交换：`i = 0` 与最后一个交换，`i = 1` 与倒数第二个交换，以此类推。偶数长度时恰好两两换完，奇数长度时正中间元素不动。时间 $O(n)$，原地操作只用一个 `temp`。
>
> 随机数种子来自 `time(0)`，每次运行 `rand() % 100` 产生的序列不同，所以样例中的 `89 97 94 39 34` 只是某一次运行的结果，不能作为固定输出复现；程序把逆置前后的数组分别打印一行，每个元素后带一个空格。`n` 在 1～5 之间，`arr` 使用后已 `delete[]`。

### 8. 按学号查找姓名

**原题**　把某班学生的姓名和学号分别存放到两个数组中，从键盘输入某位学生的学号，查找该学生是否在该班，若找到该学生，则显示出相应的姓名。

**输入：**

- 第一行包含一个整数 N（1 ≤ N ≤ 100），表示班级中学生的数量。
- 接下来 N 行，每行包含一个字符串和一个整数，分别表示学生的姓名（不含空格）和学号，两者之间以单个空格分隔。
- 第 N + 2 行包含一个整数 ID，表示要查找的学生学号。

**输出：**

- 如果找到该学号对应的学生，则输出一行，包含该学生的姓名；
- 如果没有找到，则输出 `"Not Found"`。

```text
样例输入：
3
ZhangSan 1001
LiSi 1002
WangWu 1003
1002
样例输出：
LiSi
```

**参考程序：**

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;  // 输入学生数量
    // 动态分配内存给两个数组，分别存储姓名和学号
    string* names = new string[n];
    int* ids = new int[n];
    // 输入每个学生的姓名和学号
    for (int i = 0; i < n; ++i) {
        cin >> names[i] >> ids[i];
    }
    // 接收要查找的学号
    int searchId;
    cin >> searchId;
    bool found = false;
    // 查找学号对应的姓名
    for (int i = 0; i < n; ++i) {
        if (ids[i] == searchId) {
            cout << names[i] << endl;
            found = true;
            break;
        }
    }
    // 如果没有找到，输出 "Not Found"
    if (!found) {
        cout << "Not Found" << endl;
    }
    // 释放动态分配的内存
    delete[] names;
    delete[] ids;
    return 0;
}
```

> **补充说明**
>
> 姓名和学号按下标一一对应存进两个并行动态数组：`names[i]` 与 `ids[i]` 属于同一名学生。读取要查找的学号后，用一次线性循环比较 `ids[i] == searchId`；一旦相等就输出同下标的 `names[i]`，把 `found` 置为 `true` 并 `break`（找到后无需再往后查）。循环结束若 `found` 仍为 `false`，说明全班没有该学号，输出 `Not Found`。时间复杂度 $O(N)$，动态分配的两个数组在返回前均用 `delete[]` 释放。
>
> 姓名用 `cin >>` 读取，故约定姓名不含空格；若班里存在相同学号，程序只输出第一个匹配的姓名。

### 9. Fibonacci 数列中的素数

**原题**　编写程序，根据输入数据 n，计算 Fibonacci 数列的前 n 项存储在数组中（数组需为动态数组），找出数组中的素数，并输出。程序利用函数 fibonacci 计算 Fibonacci 数列的前 n 项，利用函数 isPrime 判断一个数是否是素数。

**输入：** 第一行包含一个整数 n（1 ≤ n ≤ 50），表示要计算的 Fibonacci 数列的项数。

**输出：** 若干个用空格分隔的整数，表示 Fibonacci 数列中所有的素数。

```text
样例输入：
24
样例输出：
2 3 5 13 89 233 1597 28657
```

**参考程序：**

```cpp
#include <iostream>
#include <vector>
using namespace std;

// 判断一个数是否为素数
bool isPrime(int num) {
    if (num <= 1) return false;
    if (num == 2) return true;
    if (num % 2 == 0) return false;
    for (int i = 3; i * i <= num; i += 2) {
        if (num % i == 0) return false;
    }
    return true;
}

// 计算 Fibonacci 数列的前 n 项，并返回一个包含这些项的 vector
vector<int> fibonacci(int n) {
    vector<int> fib(n);
    fib[0] = 0;
    if (n > 1) {
        fib[1] = 1;
        for (int i = 2; i < n; ++i) {
            fib[i] = fib[i - 1] + fib[i - 2];
        }
    }
    return fib;
}

int main() {
    int n;
    cin >> n;  // 输入要计算的 Fibonacci 数列的项数
    // 动态计算 Fibonacci 数列的前 n 项
    vector<int> fibSequence = fibonacci(n);
    // 找出并输出 Fibonacci 数列中的素数
    bool hasPrime = false;
    for (int i = 0; i < n; ++i) {
        if (isPrime(fibSequence[i])) {
            if (hasPrime) cout << " ";
            cout << fibSequence[i];
            hasPrime = true;
        }
    }
    // 如果没有找到素数，则输出提示信息
    if (!hasPrime) {
        cout << "没有素数" << endl;
    } else {
        cout << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 数列按 $F_0 = 0$、$F_1 = 1$、$F_i = F_{i - 1} + F_{i - 2}$ 生成，存入大小为 `n` 的动态 `vector`（`fibonacci` 返回它）；`main` 依次把每一项交给 `isPrime`：先排除 `num <= 1`（0 和 1 都不是素数），单独保留 2，再排除所有偶数，最后只用奇数 `i` 试除到 `i * i <= num`。只有输出过多于一个素数时才在数字前补空格，从而得到空格分隔的一行。
>
> 样例 `n = 24` 给出 $F_0$ 到 $F_{23}$，其中素数依次为 $2, 3, 5, 13, 89, 233, 1597, 28657$（对应下标 3、4、5、7、11、13、17、23）。若 `n = 1`，唯一一项为 0，`hasPrime` 保持 `false`，输出 `没有素数`。
>
> **严重边界：`int` 溢出**。第 47 项 $F_{46} = 1\,836\,311\,903$ 还在 32 位有符号 `int` 范围内，下一项 $F_{47} = 2\,971\,215\,073$ 已超过 `INT_MAX = 2\,147\,483\,647`，后续项在 32 位 `int` 中发生有符号溢出，变成负数或错误数值。题目 $n \le 50$，当 $n \ge 48$ 时当前 `int` 版本会漏掉、错判素数（例如 $F_{47}$ 本身是素数，却已无法正确表示）；实际应把数组元素与 `isPrime` 参数改为 `long long`，并用试除到 `i * i <= num` 的 `long long` 版本处理。

![F46=1836311903 仍在 32 位 int 上限 INT_MAX=2147483647 内，F47=2971215073 越过上限发生溢出；底部列出样例 n=24 的素数](/images/cpp1223/cpp1223-22-iv09-fib-overflow-v2.svg)

### 10. 统计两个 3×4 矩阵对应位置相等元素

**原题**　输入两个 3 行 4 列的二维数组，统计其对应位置相等元素的个数。

**输入：**

- 第一行至第三行：每行包含 4 个整数，表示第一个 3×4 的二维数组，相邻整数间用空格分隔。
- 第四行至第六行：每行包含 4 个整数，表示第二个 3×4 的二维数组，相邻整数间用空格分隔。

**输出：** 一行，包含一个整数，表示两个数组对应位置相等元素的个数。

```text
样例输入：
1 2 3 4
5 6 7 8
9 10 11 12
1 2 0 4
5 0 7 0
9 0 12 13
样例输出：
6
```

**参考程序：**

```cpp
#include <iostream>
using namespace std;

int main() {
    const int rows = 3;
    const int cols = 4;
    // 定义两个 3x4 的二维数组
    int array1[rows][cols];
    int array2[rows][cols];
    // 输入第一个 3x4 的二维数组
    for (int i = 0; i < rows; ++i) {
        for (int j = 0; j < cols; ++j) {
            cin >> array1[i][j];
        }
    }
    // 输入第二个 3x4 的二维数组
    for (int i = 0; i < rows; ++i) {
        for (int j = 0; j < cols; ++j) {
            cin >> array2[i][j];
        }
    }
    // 统计对应位置相等元素的个数
    int equalCount = 0;
    for (int i = 0; i < rows; ++i) {
        for (int j = 0; j < cols; ++j) {
            if (array1[i][j] == array2[i][j]) {
                ++equalCount;
            }
        }
    }
    // 输出相等元素的数量
    cout << equalCount << endl;
    return 0;
}
```

> **补充说明**
>
> 先按行优先分别读入两个 3×4 数组，再用相同的两层循环遍历所有下标 `(i, j)`，只有 `array1[i][j] == array2[i][j]` 时把计数器 `equalCount` 加一。这里比较的是**相同位置**的值，不是两个数组中包含哪些相同元素；每对位置只比较一次。样例逐行比较：
>
> | 行 | A 的行 | B 的行 | 相等位置数 |
> | --- | --- | --- | --- |
> | 0 | 1 2 3 4 | 1 2 0 4 | 3（列 0、1、3） |
> | 1 | 5 6 7 8 | 5 0 7 0 | 2（列 0、2） |
> | 2 | 9 10 11 12 | 9 0 12 13 | 1（列 0） |
>
> 合计 $3 + 2 + 1 = 6$。时间复杂度 $O(\text{rows} \times \text{cols})$，本题固定为 12 次比较。

### 11. 矩阵鞍点

**原题**　矩阵的鞍点是指矩阵中的一个位置，该位置上的元素在其所在的行上最大、列上最小，一个矩阵也可能没有鞍点。编写一个程序，读入矩阵数据后计算该矩阵的鞍点，若有鞍点则输出鞍点的行、列位置，如没有鞍点则输出：没有鞍点。

**输入：**

- 第一行包含一个整数 n（1 ≤ n ≤ 100），表示矩阵的行数和列数（即矩阵为 n×n）。
- 接下来 n 行，每行包含 n 个用空格分隔的整数，表示矩阵的元素。

**输出：**

- 如果存在鞍点，则输出一行，包含两个整数，分别表示鞍点所在的行和列（均从 0 开始计数），中间用单个空格分隔。
- 如果没有鞍点，则输出 `"没有鞍点"`。

```text
样例输入：
3
1 2 3
4 5 4
7 8 9
样例输出：
0 2
```

**参考程序：**

```cpp
#include <iostream>
#include <vector>
using namespace std;

// 函数用于查找矩阵的鞍点
pair<int, int> findSaddlePoint(const vector<vector<int>>& matrix) {
    int n = matrix.size();
    pair<int, int> saddlePoint(-1, -1);  // 初始化为无效值
    for (int i = 0; i < n; ++i) {
        // 找到第 i 行的最大值及其列索引
        int rowMax = matrix[i][0];
        int colIndex = 0;
        for (int j = 1; j < n; ++j) {
            if (matrix[i][j] > rowMax) {
                rowMax = matrix[i][j];
                colIndex = j;
            }
        }
        // 检查这个最大值是否是其所在列的最小值
        bool isSaddle = true;
        for (int k = 0; k < n; ++k) {
            if (matrix[k][colIndex] < rowMax) {
                isSaddle = false;
                break;
            }
        }
        // 如果找到了鞍点，返回其位置并结束查找
        if (isSaddle) {
            saddlePoint = make_pair(i, colIndex);
            break;
        }
    }
    return saddlePoint;
}

int main() {
    int n;
    cin >> n;  // 输入矩阵大小
    // 动态创建 n×n 矩阵
    vector<vector<int>> matrix(n, vector<int>(n));
    // 输入矩阵元素
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            cin >> matrix[i][j];
        }
    }
    // 查找鞍点
    pair<int, int> saddlePoint = findSaddlePoint(matrix);
    // 输出结果
    if (saddlePoint.first != -1) {
        cout << saddlePoint.first << " " << saddlePoint.second << endl;
    } else {
        cout << "没有鞍点" << endl;
    }
    return 0;
}
```

> **补充说明**
>
> 对每一行先线性扫描找出该行最大值 `rowMax` 及第一次出现最大值的列 `colIndex`；再固定这一列，纵向扫描所有行，若存在某个 `matrix[k][colIndex] < rowMax`，说明 `rowMax` 不是该列最小值，不是鞍点；若整列所有元素都大于等于 `rowMax`，则它同时是列最小，满足鞍点定义。一旦找到第一行命中的鞍点就 `break` 返回，否则返回 `(-1, -1)` 由主函数输出 `没有鞍点`。每行最多做两次长度为 `n` 的扫描，最坏 $O(n^2)$，符合 $n \le 100$。
>
> 样例第 0 行最大值为 3（列 2），第 2 列三个数是 3、4、9，3 确为列最小，因此输出 `0 2`。
>
> **并列最大值与多解的局限**：代码找行最大值时使用严格 `>`，只记录**第一个**最大值的列。如果同一行有多个并列最大值，而第一个最大值所在列不是列最小、另一个并列位置才是真正鞍点，就会漏掉。例如 2 阶矩阵
>
> $$
> \begin{pmatrix}
> 5 & 5\\
> 1 & 6
> \end{pmatrix}
> $$
>
> 中 `(0, 1)` 的 5 既是第 0 行最大（与 `(0, 0)` 并列），又是第 1 列最小（5 小于 `(1, 1)` 的 6），是鞍点；但程序在第 0 行用严格 `>` 只记下首个最大值所在的第 0 列（该列最小值是 1，不满足列最小），第 1 行又只检查自己的最大值 6（第 1 列中 5 < 6，不满足），最终返回 `(-1, -1)`，输出 `没有鞍点`。若题目允许多个并列行最大或要求找出全部鞍点，应把行最大值对应的所有列都检查一遍，并按行列顺序输出全部解。

![2×2 反例 [[5,5],[1,6]]：(0,1) 的 5 与 (0,0) 并列行最大，同时是第 1 列最小；程序只检查首个行最大所在的列0，最终漏掉该鞍点并输出没有鞍点](/images/cpp1223/cpp1223-22-iv11-saddle-tie-v2.svg)

## 小结

> **关键结论**
>
> - **数组与指针**：一维数组名退化为首元素指针 `int *`，二维数组名退化为行指针 `int (*)[n]`；数组下标从 0 开始，形参数组名本质上是指针，`sizeof` 得到的不是整个数组大小。
> - **引用与指针形参**：`int &` 直接绑定实参变量，`int *` 接收地址副本，`int *&` 才既能修改指向又能通过 `*` 修改目标；值形参的修改不影响实参。
> - **字符串与动态存储**：`*` 取单个字符、不加 `*` 输出整串；`strcmp == 0` 判内容相等，不能用指针 `==`。`new[]` 配 `delete[]`、`new` 配 `delete`，重新指向时要保留原指针以便释放。
> - **原资料中的差异与边界**：矩阵题的要求 (3) 写“主对角线下之和”，代码与样例实际求副对角线和 11；函数指针填空题中 `ascending` / `descending` 的名称与传入后实际的降序 / 升序效果相反；随机数组填空固定处理 10 项而忽略 `n`；Fibonacci 题在 $n \ge 48$ 会发生 `int` 溢出；鞍点在行最大并列时只检查首个列可能漏解。

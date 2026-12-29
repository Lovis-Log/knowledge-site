---
slug: "final-paper-i"
title: "《高级程序设计语言 C++(I)》I 卷"
summary: "20 道单项选择、6 道程序阅读、15 空程序填空与 2 道编程题，附原卷参考答案、评分标准与补充解析。"
updatedAt: "2026-12-29"
content_type: "reference"
group: "exam"
displayNumber: "I 卷"
tags: ["C++", "期末考试"]
sources: [{"kind": "article", "title": "C＋＋I卷.pdf", "url": "https://drive.google.com/file/d/12Y5X62hiKvHzMJpRhBf8Y7gwzElzXBH8/view"}, {"kind": "article", "title": "C＋＋I卷答案.pdf", "url": "https://drive.google.com/file/d/1InOAF8rs3CLOuYIDWwdwViitx9QMB0it/view"}]
---

华南理工大学本科生期末考试，闭卷 120 分钟，满分 100 分。试卷抬头印作「《高级程序设计语言 C++(I)》A 卷」，原始文件名为「C＋＋I卷」。

## 一、单项选择题（20 小题，每小题 1 分，共 20 分）

**答案速查**

| 题号 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | A | B | C | D | A | B | C | D | D | B |

| 题号 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | C | A | D | C | B | A | D | C | A | B |

### 1. 后缀自增不能作为左值
<!-- homework-topic: 后缀自增不能作为左值 -->

**原题**　下列表达式选项中，（　）是不正确的。

- A. `++(x++)`
- B. `x+++y`
- C. `++x+y`
- D. `++(++y)`

**答案：A。**

> **补充解析**
>
> 前缀 `++` 的操作数必须是可修改的左值。A 的内层 `x++` 是后缀自增，表达式的值是自增前的旧值，属于右值，不能再对它执行前缀 `++`。
>
> B 按词法最长匹配拆成 `x++ + y`，合法；C 是先 `++x` 再与 y 相加；D 的内层 `++y` 返回 y 本身（左值），所以 `++(++y)` 合法。

### 2. 合法常量与转义字符
<!-- homework-topic: 合法常量与转义字符 -->

**原题**　下列选项中，（　）是合法的常量。

- A. `3.15e3.1`
- B. `'\105'`
- C. ‘name’（原卷使用中文引号）
- D. `.E10`

**答案：B。**

> **补充解析**
>
> B 是八进制转义字符，`\105` 表示八进制 105，即十进制 69，对应字符 `'E'`，是合法的字符常量。
>
> A 中指数部分必须是整数，`3.1` 出现在 `e` 后非法；C 是用单引号括起多个字符的写法，不是标准字符常量；D 的 `E` 前没有尾数，非法。

### 3. 区间条件的逻辑表达式
<!-- homework-topic: 区间条件的逻辑表达式 -->

**原题**　用逻辑表达式表示“大于 0 而小于 100 的数”，正确的（　）。

- A. `0<x<100`
- B. `x>0 || x<100`
- C. `!(x<=0 || x>=100)`
- D. `x>0 & x<100`

**答案：C。**

> **补充解析**
>
> 条件“$0<x<100$”应写成 `x>0 && x<100`。C 用德摩根律把否定分配到括号内：`!(x<=0 || x>=100)` 等价于 `x>0 && x<100`。
>
> A 会把比较串联成 `(0<x)<100`，结果恒为真；B 中任意实数至少满足一个条件，也恒为真；D 用的是按位与 `&`，对两个比较结果虽然碰巧得到相同真假值，但不是标准的逻辑与写法，本题按逻辑表达式选 C。

### 4. 逗号表达式与条件运算符
<!-- homework-topic: 逗号表达式与条件运算符 -->

**原题**　`int x,y;` 表达式 `((x=5，y=3，x>y)?(x++,x-y):(y++，x+y))` 的值是（　）。

- A. 8
- B. 9
- C. 2
- D. 3

**答案：D。**

> **补充解析**
>
> 先算条件部分的逗号表达式：`x=5`、`y=3`，最后一项 `x>y` 为真，整个逗号表达式的值为真，因此执行 `(x++, x-y)`。
>
> 进入分支后 `x++` 使 x 变为 6，随后 `x-y` 等于 $6-3=3$，逗号表达式取最后一项的值 3（原卷中逗号写作中文全角，按 C++ 逗号理解）。

### 5. 判断是否死循环
<!-- homework-topic: 判断是否死循环 -->

**原题**　以下程序段没有形成死循环的是（　）。

- A. `int x=8; while(x){ --x; }`
- B. `int x=10; do{x++;}while(x>=10);`
- C. `for(;;);`
- D. `int x=10; while(10){ x=x%13; if(x>10) break; }`

**答案：A。**

> **补充解析**
>
> A 中 x 从 8 逐次减到 0，`while(x)` 条件变为假，循环结束。
>
> B 的 x 只增不减，`x>=10` 永远为真；C 是死循环的标准写法；D 的循环条件恒为常量 10（永真），循环体内 `10%13` 仍为 10，`x>10` 始终不成立，`break` 永远不执行。

### 6. 赋值作循环条件
<!-- homework-topic: 赋值作循环条件 -->

**原题**　下面 for 语句执行时的循环次数为（　）。

```cpp
int x, y;
for (x = 10, y = 20; x = y;) {
    cout << x << y << endl;
    x++;
    y--;
}
```

- A. 无限
- B. 20
- C. 10
- D. 0

**答案：B。**

> **补充解析**
>
> 循环条件写的是赋值 `x = y`，不是相等比较 `x == y`。每轮先用 y 的当前值给 x 赋值并判断它是否为 0，然后执行循环体，循环体中 y 再减 1。
>
> 初值 y = 20，每轮结束时 y 减少 1：y 从 20 变到 1 时条件均为真，共执行 20 轮；第 20 轮结束后 y 变成 0，下一次判断 `x = 0` 为假，循环终止。

> **误区**：`for` 条件里的单个等号是赋值表达式，其值等于 y；若误看成 `x==y`，会得到 y 递减后与 x 的关系而判断错。本题不是死循环，因为 y 每轮都递减，最终会变成 0。

### 7. switch 的贯穿
<!-- homework-topic: switch 的贯穿 -->

**原题**　下列代码编译执行后，屏幕上显示的结果是（　）。

```cpp
int x = 20;
switch (x) {
    case 10: cout << "1";
    case 20: cout << "2";
    default: cout << "default";
}
```

- A. `2`
- B. `12`
- C. `2default`
- D. `12default`

**答案：C。**

> **补充解析**
>
> x 等于 20，从 `case 20` 进入并输出 `"2"`。该分支末尾没有 `break`，控制流继续向下贯穿执行 `default`，再输出 `"default"`，所以结果是 `2default`。

### 8. 短路求值
<!-- homework-topic: 短路求值 -->

**原题**　下列语句执行后，z 的值是（　）。

```cpp
int x = 0, y = 1, z = 1;
++x && y-- || ++z;
```

- A. 0
- B. 不确定
- C. 2
- D. 1

**答案：D。**

> **补充解析**
>
> 逻辑与 `&&` 的优先级高于逻辑或 `||`，且二者都从左向右短路求值。先算 `++x`：x 变为 1，结果为真；于是继续算 `y--`，表达式值为 1（真），y 自身变为 0。此时 `&&` 左侧已为真，`||` 决定不再计算右侧的 `++z`，z 保持 1。

> **误区**：`y--` 的判断使用自减前的旧值，判断为真后 y 仍会减 1；而右侧 `++z` 在短路发生后完全不执行，不能按“从左到右都算一遍”理解。

### 9. 指向常量的指针形参
<!-- homework-topic: 指向常量的指针形参 -->

**原题**　已知下列语句可以正确执行 `const double PI=3.14; cout<< anoyf (&PI)<<endl;`，则 anoyf 函数的原型是（　）。

- A. `double anoyf(double *)`
- B. `double anoyf(double &)`
- C. `double anoyf(const double &)`
- D. `double anoyf(const double *)`

**答案：D。**

> **补充解析**
>
> `&PI` 取 const double 变量的地址，类型是 `const double *`，形参必须能接收指向常量的指针，D 完全匹配。若形参写成 A 的 `double *`，会把 const 指针传给非 const 形参而编译失败；B、C 是引用形参，不能接收指针实参。

### 10. 函数指针的调用写法
<!-- homework-topic: 函数指针的调用写法 -->

**原题**　设有下列语句：

```cpp
double ave(double a, double b, double c);
double (*ptr)(double, double, double) = ave;
double x, y, z;
```

以下正确调用函数的代码是（　）。

- A. `*ptr(x,y,z)`
- B. `(*ptr)(x,y,z)`
- C. `(&ptr)(x,y,z)`
- D. `ptr(&x,&y,&z)`

**答案：B。**

> **补充解析**
>
> ptr 是指向“接收三个 double、返回 double”的函数的指针。调用时先解引用取出函数，再用参数列表调用：`(*ptr)(x,y,z)`，B 正确。
>
> A 中函数调用优先级高于解引用，`*ptr(x,y,z)` 会被理解为 `*(ptr(x,y,z))`，试图解引用一个 double 返回值；C 中 `&ptr` 是函数指针的地址，类型不符；D 传入的是地址而非三个 double 参数。

### 11. 非 const 引用的实参
<!-- homework-topic: 非 const 引用的实参 -->

**原题**　有函数原型 `void anoyf(double &);`，在下列选项中，正确的语句是（　）。

- A. `double x = 6.18; anoyf(&x);`
- B. `double x = 6.18; anoyf(x * 3.14);`
- C. `double x = 6.18; anoyf(x);`
- D. `anoyf(6.18);`

**答案：C。**

> **补充解析**
>
> 非 const 引用只能绑定到同类型的左值变量。C 传入变量 x，合法。
>
> A 传的是指针 `&x`；B 的 `x * 3.14` 是临时值，无法绑定非 const 引用；D 的常量字面量也不能绑定非 const 引用。若函数不修改实参，应改用 `const double &`。

### 12. 指针数组与二维数组
<!-- homework-topic: 指针数组与二维数组 -->

**原题**　若定义语句 `int iary[2][2], *ptr[2];`，以下语句中正确的是（　）。

- A. `ptr[0] = iary[0];`
- B. `ptr = iary[0];`
- C. `ptr[0] = iary[0][0];`
- D. `ptr = iary;`

**答案：A。**

> **补充解析**
>
> `ptr` 是含两个元素的指针数组，元素类型为 `int *`。`iary[0]` 是二维数组第一行，表达式里退化为指向首元素 `iary[0][0]` 的 `int *`，因此赋给 `ptr[0]` 合法。
>
> B、D 试图给数组名 ptr 整体赋值，数组名不是可修改左值；C 把 int 元素值 `iary[0][0]` 赋给 `int *` 类型不匹配。

### 13. 分支执行后的 i 值
<!-- homework-topic: 分支执行后的 i 值 -->

**原题**　`int x=4,y=5,z=6,i;`，下列各程序段执行后 i 的值不为 6 的是（　）。

- A. `if (x<6) i=6; else if (x<5) i=5; else i=4;`
- B. `if (x<6) i=6; if (x<5) i=4; if (y<z) i=z;`
- C. `if (z<x) i=4; else if (y<x) i=5; else i=6;`
- D. `if (x<y) i=y; if (x<4) i=4; if (z<x) i=x;`

**答案：D。**

> **补充解析**
>
> 代入 x=4、y=5、z=6。D 中第一个条件 `4<5` 成立，i 变为 5；第二个条件 `4<4` 不成立；第三个条件 `6<4` 不成立，最终 i 为 5，不等于 6。
>
> A 第一个条件成立，i=6；B 先得 i=6，中间条件 `4<5` 不成立，最后 `5<6` 成立使 i=6；C 前两个条件均不成立，走 `else` 得 i=6。

### 14. typedef 语句
<!-- homework-topic: typedef 语句 -->

**原题**　下面类型定义语句中，错误的是（　）。

- A. `typedef double Newtype(double);`
- B. `typedef int Newtype[10];`
- C. `typedef Real:double;`
- D. `typedef double Real;`

**答案：C。**

> **补充解析**
>
> `typedef` 后面依次写原有类型和新的类型别名，中间不加冒号。C 的 `Real:double` 语法错误，正确写法应类似 `typedef double Real;`。
>
> A 定义函数类型别名，B 定义含 10 个 int 的数组类型别名，D 为 double 起别名，均合法。

### 15. strlen 与转义序列
<!-- homework-topic: strlen 与转义序列 -->

**原题**　已知 `char c_ary[]="\101Your\tare\twelcome!\12\0,Here!";`，则 `strlen(str)` 的值为（　）。

- A. 34
- B. 19
- C. 36
- D. 26

**答案：B。**

> **补充解析**
>
> `strlen` 从首字符开始计数，遇到第一个 `'\0'` 停止，且不把 `'\0'` 计入长度。各转义序列都只占一个字符：`\101` 是字符 `A`（1 个），`\t` 是制表符（各 1 个），`\12` 是八进制换行的转义（1 个），`\0` 是字符串结束符。
>
> 计数为 `A`(1) + `Your`(4) + `\t`(1) + `are`(3) + `\t`(1) + `welcome!`(8) + `\12`(1) = 19，后面的 `,Here!` 不会被计入。题干中的 `strlen(str)` 应为 `strlen(c_ary)`，符号名是笔误。

![转义序列逐个计数：A Your \t are \t welcome! \12 共 19 个字符，遇到 \0 停止，后面的 ,Here! 不计入](/images/cpp-review-rework/26-i15-strlen-escape.webp)

*图：strlen 遇到第一个 `\0` 即停止，各转义序列只算一个字符，总长度为 19。*

> **误区**：`\101`、`\12` 是按八进制解析的单个字符，不是多个字符；`\0` 结束计数后，后面的内容即使含有其他字符也不影响 `strlen`。此外数组下标计数从 0 开始，不要把结尾的 `\0` 也算进长度。

### 16. 结构体指针成员访问
<!-- homework-topic: 结构体指针成员访问 -->

**原题**　有以下说明语句：

```cpp
struct Employee {
    int code;
    double salary;
};
Employee emp1, *ptr = &emp1;
```

则下面引用形式错误的是（　）。

- A. `*ptr.salary`
- B. `ptr->code`
- C. `emp1.salary`
- D. `(*ptr).code`

**答案：A。**

> **补充解析**
>
> 成员运算符 `.` 的优先级高于解引用 `*`，A 的 `*ptr.salary` 会被解析成 `*(ptr.salary)`；但 ptr 是指针，不能直接用 `.` 访问成员，编译错误。
>
> B 用 `->` 通过指针访问成员，正确；C 通过结构体变量访问，正确；D 先用括号解引用得到 `*ptr`（即 emp1），再访问成员，正确。

### 17. 函数原型与默认参数
<!-- homework-topic: 函数原型与默认参数 -->

**原题**　下列函数原型声明中不正确的是（　）。

- A. `anoyf(int x, int y=1);`
- B. `anoyf(int x=abs(-5));`
- C. `anoyf(int x=1);`
- D. `anoyf(int x，y=1);`

**答案：D。**

> **补充解析**
>
> 函数原型中每个形参都必须有自己的类型。D 的第二个形参 `y` 前缺少类型，而且中间用了中文逗号，语法不合法。
>
> 默认参数可以是常量或常量表达式，A、C 合法；B 用 `abs(-5)` 作为默认值，类型为 int，合法（需在调用前包含相应声明或头文件）。默认参数规则还要求：某参数带默认值后，其右侧所有参数都必须有默认值。

### 18. 指针算术与数组元素
<!-- homework-topic: 指针算术与数组元素 -->

**原题**　已知 `double dary[]={1.1,2.2,3.3,4.4}, *ptr=dary;`，不能表示数组 dary 中元素的式子是（　）。

- A. `dary[0]`
- B. `*ptr`
- C. `dary + 1`
- D. `dary[ptr - dary]`

**答案：C。**

> **补充解析**
>
> `dary + 1` 的类型是 `double *`，它指向第二个元素 `dary[1]`，表示的是地址而不是某个元素的值，所以不能表示数组中的元素。
>
> A 是第一个元素；B 的 `*ptr` 是 `dary[0]`；D 中 `ptr - dary` 是两个同数组指针相减得 0，`dary[0]` 仍是元素值。

### 19. 二维数组按行存储
<!-- homework-topic: 二维数组按行存储 -->

**原题**　已知 `int iary[2][3]={1,2,3,4,5,6};`，执行 `cout<<iary[1][1];` 语句输出的值是（　）。

- A. 5
- B. 4
- C. 2
- D. 1

**答案：A。**

> **补充解析**
>
> 二维数组按行优先存储，初值依次填成两行三列：第一行 `iary[0]` 为 1、2、3，第二行 `iary[1]` 为 4、5、6。`iary[1][1]` 是第二行第二个元素，值为 5。

### 20. 字符指针数组
<!-- homework-topic: 字符指针数组 -->

**原题**　已知 `char *str_ary[]={ "Pascal ", "Java", "Python", "C++ "};`，则 `cout<< str_ary[1];` 的输出结果是（　）。

- A. `P`
- B. `Java`
- C. `a`
- D. `Pascal`

**答案：B。**

> **补充解析**
>
> `str_ary` 是含 4 个元素的字符指针数组，每个元素保存一个字符串字面量的首地址。下标从 0 开始，`str_ary[1]` 指向字符串 `"Java"`，`cout` 输出整个字符串直到 `'\0'`，结果为 `Java`。

## 二、写出下列程序的执行结果（6 小题，每小题 5 分，共 30 分）

### 1. 整数除法、浮点除法与字符转换
<!-- homework-topic: 整数除法、浮点除法与字符转换 -->

**原题**

```cpp
#include <iostream>
using namespace std;

int main() {
    int x;    char y;    double z;
    x = 3.0/4;
    z = 3.0/4;
    cout << x << '\t' << z << endl;
    x = 1 + 'A';
    y = 1 + 'A';
    cout << x << '\t' << y << endl;
    cout << 1 + 'A' << endl;
}
```

**解答**

```text
0       0.75
66      B
66
```

（每行中的 `\t` 为制表符，按 8 列制表位对齐；第一行在 `0` 后跳到第 8 列输出 `0.75`。）

> **补充解析**
>
> `3.0/4` 两边有浮点数，按浮点除法得 0.75。赋给 int 变量 x 时小数部分被直接截断，x 得 0；赋给 double 变量 z 时保留 0.75。
>
> 字符 `'A'` 的 ASCII 码是 65，`1 + 'A'` 为 int 值 66，所以 x 输出 66，第三行直接输出 `1 + 'A'` 也输出 66。`y` 是 char，赋值时把整数 66 转成对应字符 `'B'`，第二行中间一项输出字符 `B`。

### 2. setw 与斐波那契数列
<!-- homework-topic: setw 与斐波那契数列 -->

**原题**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int n = 5, i, a0 = 0, a1 = 1, x;
    a0 = 0;
    a1 = 1;
    cout << setw(5) << a0 << setw(5) << a1;
    for (i = 3; i <= n; i++) {
        x = a0 + a1;
        cout << setw(5) << x;
        a0 = a1;
        a1 = x;
    }
    cout << endl;
}
```

**解答**

```text
    0    1    1    2    3
```

> **补充解析**
>
> `setw(5)` 只对紧随其后的一个输出项生效，表示该项至少占 5 个字符宽度并右对齐，因此每个一位数前有 4 个空格。循环开始前输出 $a_0=0$、$a_1=1$；循环变量 $i=3,4,5$ 共执行 3 次，每次 $x=a_0+a_1$ 后把 $a_1$ 移到 $a_0$、$x$ 移到 $a_1$，依次输出 1、2、3。

### 3. 递归读入与回溯输出
<!-- homework-topic: 递归读入与回溯输出 -->

**原题**

```cpp
//程序输入为：Hello world
#include <iostream>
using namespace std;

void anonyf() {
    char ch;
    cin.get(ch);
    if (ch != '\n')
        anonyf();
    if (ch >= 'a' && ch <= 'z')
        cout.put(ch);
}

int main() {
    anonyf();
    cout << endl;
}
```

**补充解答**

```text
dlrowolle
```

> **补充解析**
>
> 每层 `anonyf` 先 `cin.get(ch)` 读入一个字符，只要不是换行符就继续递归读下一个；读到 `'\n'` 后不再递归，但函数还没有立刻返回，而是继续执行下面的 `if` 判断（换行符不是小写字母，不输出）。之后各层按“后读入的先返回”的顺序回溯，依次判断并输出小写字母。
>
> 原答案输入的是 `Hello World`，大写 W 被跳过，输出为 `dlroolle`。

![递归调用与回溯：输入 Hello world 依次压栈 12 个字符，换行处返回，回溯时按 d l r o w o l l e 输出 dlrowolle](/images/cpp-review-rework/26-ii03-recursion-reverse.webp)

*图：递归先读到换行符再逐层回溯，输出顺序与读入顺序相反；大写字母与非小写字符被条件跳过。*

> **理解关键**：递归函数中写在递归调用之后的语句，要等所有更深层调用返回后才执行。因此“读入顺序”和“输出顺序”相反，这是本题输出倒序小写字母的根本原因。

### 4. 二维数组按列填数
<!-- homework-topic: 二维数组按列填数 -->

**原题**

```cpp
#include <iostream>
using namespace std;

const int N = 3;

int main() {
    int a[N][N] = {0}, i, j;
    int k = N * N;
    for (i = 0; i < N; i++)
        for (j = 0; j < N; j++)
            a[j][i] = k, k--;
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++)
            cout << *(*(a + i) + j) << '\t';
        cout << endl;
    }
}
```

**解答**

```text
9       6       3
8       5       2
7       4       1
```

> **补充解析**
>
> 赋值语句是 `a[j][i] = k--`：第一维下标是行号 j，第二维下标是列号 i。外层循环 i 从 0 到 2 变化，所以每次填满一整列；内层循环 j 从 0 到 2 变化，行号从上到下。k 从 9 开始每赋一次减 1，按列填入得第 0 列 9、8、7，第 1 列 6、5、4，第 2 列 3、2、1。
>
> 输出时 `*(*(a + i) + j)` 等价于 `a[i][j]`，i 是行号、j 是列号，按行输出就是 9 6 3、8 5 2、7 4 1。

![3×3 数组按列填入顺序：第 0 列 9、8、7，第 1 列 6、5、4，第 2 列 3、2、1；按行输出为 9 6 3、8 5 2、7 4 1](/images/cpp-review-rework/26-ii04-matrix-column-fill.webp)

*图：`a[j][i]` 中 i 控制列、j 控制行，按列填完后再按行打印，得到转置后的排列。*

> **误区**：不要把 `a[j][i]` 的两个下标顺序与输出循环的顺序混淆；若写成 `a[i][j]`，矩阵会变成按行填 9、8、7、6、5、4、3、2、1，输出结果完全不同。输出末尾每行还有一个 `\t`，所以行尾会多一个制表符。

### 5. 位掩码与左移输出二进制
<!-- homework-topic: 位掩码与左移输出二进制 -->

**原题**

```cpp
#include <iostream>
using namespace std;

void anonyf(unsigned value);

int main() {
    unsigned x = 15;
    anonyf(x);
}

void anonyf(unsigned value) {
    unsigned c;
    unsigned bitmask = 1 << 31;
    for (c = 1; c <= 32; c++) {
        cout << (value & bitmask ? '1' : '0');
        value <<= 1;
        if (c % 8 == 0)
            cout << ends;
    }
    cout << endl;
}
```

**补充解答**

```text
00000000000000000000000000001111
```

> **补充解析**
>
> `bitmask = 1 << 31` 在 32 位无符号整数中是最高位为 1、其余位为 0 的掩码 `0x80000000`。循环共 32 次，每轮用 `value & bitmask` 判断当前最高位是 0 还是 1 并输出字符，然后执行 `value <<= 1`，把下一位移到最高位再判断。
>
> 答案中标作第 5 题的截图实际对应第 6 题。
>
> 初值 15 的二进制是 `00000000 00000000 00000000 00001111`，前 28 次输出 0，最后 4 次输出 1。每 8 次执行一次 `cout << ends`，`ends` 是输出空字符的操纵符，终端不显示它，所以可见结果为 32 个连续字符：28 个 0 后接 4 个 1。

![32 位位掩码逐位检测：value=15 的二进制为 28 个 0 和 4 个 1，bitmask 固定检测最高位，每 8 位输出一个不可见空字符](/images/cpp-review-rework/26-ii05-bitmask-shift.webp)

*图：`value` 每轮左移一位，掩码始终检测最高位，循环结束后按组写出 8 位二进制串。*

> **误区**：`value <<= 1` 中 15 是无符号数，左移溢出按模 $2^{32}$ 丢弃高位，不会影响后续位；如果把 `bitmask` 定义成有符号 `int`，`1 << 31` 可能产生符号位问题。`ends` 写入的是 `'\0'` 而不是空格，屏幕上看起来连在一起，不要误以为没有分组。

### 6. 指针传值与指针引用
<!-- homework-topic: 指针传值与指针引用 -->

**原题**

```cpp
#include <iostream>
using namespace std;

void fun1(int *p) {
    p = new int(10);
    cout << "fun1: *p = " << *p << endl;
}

void fun2(int *&q) {
    q = new int(5);
    cout << "fun2: *q = " << *q << endl;
}

int main() {
    int *r = new int(100);
    fun1(r);
    cout << *r << endl;
    fun2(r);
    cout << *r << endl;
}
```

**解答**

```text
fun1: *p = 10
100
fun2: *q = 5
5
```

> **补充解析**
>
> main 一开始让 r 指向堆上的 100。调用 `fun1(r)` 时，形参 `int *p` 是按值传递的指针副本：函数内 `p = new int(10)` 只是让局部 p 改指向一个新的堆对象 10，main 中的 r 仍然指向 100；fun1 返回后 p 消失，输出 `fun1: *p = 10` 后，main 输出的 `*r` 仍是 100。
>
> 调用 `fun2(r)` 时，形参 `int *&q` 是指针的引用，q 就是 main 中 r 的别名，没有复制指针。函数内 `q = new int(5)` 直接把 r 改成指向新的堆对象 5，所以输出 `fun2: *q = 5` 后，main 输出 `*r` 为 5。

![指针传值与指针引用对比：main 的 r 初始指向堆上的 100；fun1 的副本 p 改指新对象 10 不影响 r；fun2 的引用 q 让 r 改指新对象 5](/images/cpp-review-rework/26-ii06-pointer-value-vs-ref.webp)

*图：`int *p` 修改的是形参副本的指向，`int *&q` 修改的是调用方的指针本身，所以最后 `*r` 变成 5。*

> **理解关键**：区分“通过指针修改它指向的内容”和“修改指针本身的指向”。要改变指针变量本身（例如让它指向新 `new` 出来的内存），形参必须用指针的引用 `int *&` 或二级指针 `int **`；只用一级指针传值只能在函数内改副本。

> **误区**：三次 `new` 分别创建了 100、10、5 三个堆对象，程序只保留最后一个，前两个都没有 `delete`，结束时造成内存泄漏；考试按题目原程序写输出，不需要补上释放语句。

## 三、根据以下各题目要求，将程序的空格处补充完整（15 空，每空 2 分，共 30 分）

### 1. 字符过滤与退出
<!-- homework-topic: 字符过滤与退出 -->

**原题**　以下程序的功能是从键盘输入字符：若输入的为英文字母（q 和 Q 除外），则直接输出；若输入的为其他字符则不输出；若输入的为 q 或 Q，直接退出程序。请在划线部分填上适当的语句，使程序完整。

```cpp
#include <iostream>
using namespace std;

int main() {
    char ch;
    while (1) {
        cin >> ch;
        if (______)          // #1
            ______;          // #2
        else if (______)     // #3
            cout << ch;
    }
}
```

**评分标准**：每空 2 分，本小题共 6 分。

**解答**

1. #1：`ch=='Q'||ch=='q'`
2. #2：`break`
3. #3：`ch>='A' && ch<='Z'||ch>='a' && ch<='z'`

> **补充解析**
>
> #1 判断输入的字符是否为 q 或 Q；两个单引号里的字符都要判断，且用逻辑或连接，任一成立就进入退出分支。#2 在循环体内执行 `break`，立即跳出 `while (1)` 结束程序；不能写成 `return` 之外的无效表达式。#3 判断是否为英文字母，大写 `'A'..'Z'` 和小写 `'a'..'z'` 两段用 `||` 连接，每段内部用 `&&`。由于 `&&` 的优先级高于 `||`，本题原解未加括号也等价于 `(ch>='A' && ch<='Z') || (ch>='a' && ch<='z')`。

> **误区**：`cin >> ch` 会跳过空白字符，因此空格和回车不会被读入；若题目要求处理空格，应改用 `cin.get(ch)`。字母区间不能写成 `'A' <= ch <= 'Z'`，C++ 会把它解析为 `('A' <= ch) <= 'Z'`。

### 2. 奖金税率分段计算
<!-- homework-topic: 奖金税率分段计算 -->

**原题**　奖金税率计算公式如下表所示（a 代表奖金，r 代表税率）。以下程序实现输入一个奖金数，输出税率、应交税款以及实得奖金数。请在划线部分填上适当的内容，使程序能正确运行。

| 奖金数 $a$（元） | 税率 $r$ |
| --- | --- |
| $a < 1000$ | $0\%$ |
| $1000 \le a < 2000$ | $2\%$ |
| $2000 \le a < 4000$ | $4\%$ |
| $4000 \le a < 8000$ | $8\%$ |
| $a \ge 8000$ | $10\%$ |

```cpp
#include <iostream>
using namespace std;

int main() {
    int a, b, r;
    cout << "请输入奖金数：" << endl;
    cin >> a;
    if (______)                       // #4
        r = 10;
    else {
        b = ______;                   // #5
        switch (b) {
            case 0: r = 0; break;
            case 1: r = 2; break;
            case 2: case 3: r = 4; break;
            case 4: case 5: case 6:
            case 7: ______;           // #6
            default: cout << "输入错误" << endl;
        }
    }
    cout << "税率: " << r << "%" << endl;
    cout << "应交税款: " << a*r/100 << endl;
    cout << "实得奖金额: " << a*(1-r)/100 << endl;
}
```

原卷首行漏印了预处理指令的 # 号。

**评分标准**：每空 2 分，本小题共 6 分。

**解答**

1. #4：`a>=8000`
2. #5：`b=a/1000`
3. #6：`r=8; break`

> **补充解析**
>
> 先单独处理 $a \ge 8000$ 的最高档，因为使用 `b = a/1000` 时该区间对应 b ≥ 8，不能放进 switch 的 0–7 中；#4 填 `a>=8000`，#6 填 `r=8; break`。
>
> 其余区间用整数除法 `a/1000` 分段：#5 填 `b=a/1000`。对应关系为：$a<1000$ 时 b=0，case 0 得 r=0；$1000 \le a<2000$ 时 b=1，得 r=2；$2000 \le a<4000$ 时 b=2 或 3，得 r=4；$4000 \le a<8000$ 时 b=4～7，得 r=8。case 4 到 case 7 共用 `r=8; break`，其中 `break` 不能少，否则会继续贯穿进入 `default` 输出“输入错误”。

> **误区**　税率 r 用百分数表示，实得奖金应写成 `a*(100-r)/100`，原卷把 100 写成了 1。

### 3. 验证哥德巴赫猜想
<!-- homework-topic: 验证哥德巴赫猜想 -->

**原题**　以下程序验证哥德巴赫猜想：一个不小于 6 的偶数可以表示为两个素数之和，如 6=3+3，8=3+5，10=3+7。程序的一次运行结果如下，请在划线部分填入恰当的语句，使程序完整。

运行结果：

```text
3+17
```

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int fun1(int n) {
    int i, mark = 1;
    if (n == 1 || n % 2 == 0) mark = 0;
    for (i = 3; i <= sqrt(n); i += 2) {
        if (n % i == 0) {
            ______;          // #7
        }
    }
    return mark;
}

void fun2(int m) {
    int i;
    for (i = 2; i <= m / 2; i++) {
        if (______)          // #8
        {
            cout << i << "+" << m - i << " ";
            return;
        }
    }
}

int main() {
    int x = 20;
    ______;                  // #9
    cout << endl;
    return 0;
}
```

**评分标准**：每空 2 分，本小题共 6 分。

**解答**

1. #7：`mark =0`
2. #8：`fun1(i)&&fun1(m-i)`
3. #9：`fun2(x)`

> **补充解析**
>
> `fun1(n)` 是素性判断，用 mark 作标记（1 表示素数，0 表示合数）；发现 n 能被 i 整除时把 mark 置 0（#7），循环结束后返回 mark。`fun2(m)` 从 i=2 开始枚举，若 i 和 m-i 都是素数，就输出这一组分解并立刻 return，保证只输出第一组（#8）；`main` 中调用 `fun2(x)` 完成对 20 的验证（#9）。20 的第一组分解是 3+17，因为 i=2 时 `fun1(2)` 返回 0，i=3 时 3 和 17 都是素数。

> **误区**：`fun1` 把 2 判成非素数（`n%2==0` 时直接置 0），严格说这是原程序的一个小漏洞；但对不小于 6 的偶数 m，若一组分解中含 2，另一个数 m-2 是大于 2 的偶数，不可能是素数，所以漏掉 2 不会漏掉有效分解。循环条件 `i <= m/2` 避免重复输出 3+17 和 17+3；`return` 使找到第一组后立即结束。

### 4. 最接近平均值的元素
<!-- homework-topic: 最接近平均值的元素 -->

**原题**　以下程序是求一整型数组中与数组元素平均值最接近的那个元素的值及其下标。程序的一次运行结果如下图所示，请将程序补充完整。

运行结果（第一行为输入的个数，第二行为数组元素）：

```text
6
100 80 90 70 85 80
平均值=84    最接近的元素值是：85    下标是：4
```

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int main() {
    int m, i, t;
    int sum, diff;
    cin >> m;
    int score[100] = {0};
    sum = 0;
    for (i = 0; i < m; i++) {
        cin >> score[i];
        sum = sum + score[i];
    }
    i = 0;
    ______;                  // #10
    diff = score[i] - sum / m;
    for (i = 1; i < m; i++) {
        if (abs(diff) == 0) ______;      // #11
        else if (abs(diff) > abs(score[i] - sum / m)) {
            t = i;
            ______;                       // #12
        }
    }
    cout << "\n平均值=" << sum / m << "\t最接近的元素值是：" << score[t] << "\t下标是：" << t << endl;
    return 0;
}
```

**评分标准**：每空 2 分，本小题共 6 分。

**解答**

1. #10：`t=0`
2. #11：`break`
3. #12：`diff=score[t]-sum/m`

> **补充解析**
>
> 先以首个元素 score[0] 作为当前最接近平均值的候选，所以 #10 初始化下标 `t=0`，随后用首个元素与整数平均值 `sum/m` 的差初始化 `diff`。
>
> 循环从 i=1 开始比较其余元素。若当前候选与平均值的差已经是 0（abs(diff)==0），说明找到了完全等于平均值的元素，可以直接 `break` 结束查找（#11）。若当前元素与平均值的距离严格更小，就把最优下标更新为 `t=i`，并同步更新当前最小差值（#12）。样例总和 505，整数平均值 sum/m=84，各元素与 84 的差依次为 16、-4、6、-14、1、-4，最小绝对差为 1，对应 85，下标 4（下标从 0 开始）。

> **误区**：#12 必须同步更新 `diff`，否则后面的元素仍在和旧的差值比较，可能选错最接近的元素。差值为 0 时直接 break 才能保证答案为第一个完全相等的元素；更新条件用的是严格大于 `>`，所以遇到同样接近的元素会保留先出现的下标。另外平均值用整数除法 `sum/m` 截断，且数组容量只有 100，实际输入需满足 $1 \le m \le 100$。

### 5. 职工工资排序
<!-- homework-topic: 职工工资排序 -->

**原题**　以下程序的功能是按工资高低排序输出职工的工资表，职工信息包括职工号、职工姓名、工资。程序的一次运行结果如下图所示。请将程序补充完整。

运行结果（前三行为输入；程序先提示职工人数，再读入姓名、职工号、工资）：

```text
5
输入职工信息：
alice 1001 10101
bob 1002 12000
frank 1003 12333
gap 1004 11000
aodi 1005 11500
以工资数目为关键字排列
输出排序后信息：
frank   1003    12333
bob     1002    12000
aodi    1005    11500
gap     1004    11000
alice   1001    10101
```

```cpp
#include <iostream>
using namespace std;

struct Emp {
    unsigned int uid;
    char name[10];
    double score;
};

void Sort(Emp*, const int);
void Input(Emp*, const int);
void Output(const Emp*, const int);

int main() {
    Emp *p;
    int total;
    cout << "输入职工人数：";
    cin >> total;
    ______;                    // #13
    cout << "输入职工信息：\n";
    Input(p, total);
    cout << "以工资数目为关键字排列\n";
    Sort(p, total);
    cout << "输出排序后信息：\n";
    Output(p, total);
}

void Input(Emp *all, const int n) {
    int i;
    for (i = 0; i < n; i++) {
        cin >> all[i].name >> all[i].uid >> all[i].score;
    }
}

void Sort(Emp *all, const int n) {
    int i, j;
    Emp temp;
    for (i = 1; i < n; i++) {
        for (j = 0; ______; j++)          // #14
            if (all[j].score < all[j + 1].score) {
                temp = all[j];
                all[j] = all[j + 1];
                ______;                   // #15
            }
    }
}

void Output(const Emp *all, const int n) {
    for (int i = 0; i < n; i++)
        cout << all[i].name << '\t' << all[i].uid << '\t' << all[i].score << endl;
}
```

**评分标准**：每空 2 分，本小题共 6 分。

**解答**

1. #13：`p=new Emp[total]`
2. #14：`j<=n-1-i`
3. #15：`all[j+1]=temp`

> **补充解析**
>
> #13 按输入人数 total 动态创建一个 Emp 数组，`p` 才能作为数组首地址传给 Input、Sort 和 Output。Sort 用冒泡排序按 `score` 从大到小排列：外层 i 从 1 到 n-1 控制轮数，内层 j 从 0 开始比较相邻元素 all[j] 与 all[j+1]；每轮结束后末尾 i 个元素已经排好，所以上界是 `j<=n-1-i`（#14）。
>
> 交换时先把 all[j] 保存到 `temp`，再把 all[j+1] 赋给 all[j]，最后把 temp 写回 all[j+1]（#15）。样例中的排序结果为 12333、12000、11500、11000、10101，与截图一致。

![冒泡排序四轮边界：n=5 时 i=1 到 4 依次比较 4、3、2、1 次，每轮把未排序区最小值换到右端，最终得到 12333、12000、11500、11000、10101](/images/cpp-review-rework/26-iii05-bubble-passes.webp)

*图：`j ≤ n-1-i` 让每轮只比较未归位的前缀，i=1 时 j 从 0 到 3，最后一轮 j 只取 0。*

> **误区**　首次循环 i = 1，j 最大取 n − 2，右侧元素下标恰好为 n − 1。若让 j 取到 n − 1，访问下一项就会越界。

## 四、按下列各小题的要求编写程序（共 2 小题，第 1 小题 6 分，第 2 小题 14 分，共 20 分）

**评分标准**：第 1 小题 6 分；第 2 小题 14 分，其中 Create 函数 8 分、Show 函数 6 分。

### 1. 迭代法求平方根
<!-- homework-topic: 迭代法求平方根 -->

**原题**　编写一个函数 SQRT，使用迭代公式 $x_{n+1}=\dfrac{x_n+\dfrac{a}{x_n}}{2}$（$n=0,1,2,\ldots$；$x_0=\dfrac{a}{2}$）求正整数 a 的平方根。并在主程序中调用函数，计算正整数的平方根，程序的一次运行结果如下图所示。请给出 SQRT 函数的定义。（6 分）

运行结果：

```text
80
80的平方根是：8.94428
```

原卷给出的包含指令和主函数如下，SQRT 的定义由考生补在 `main` 之前：

```cpp
#include <iostream>
#include <cmath>
using namespace std;

int main() {
    int m;
    cin >> m;
    cout << m << "的平方根是：" << SQRT(m) << endl;
    return 0;
}
```

**解答**

```cpp
double SQRT(int a) {
    double x = a/2;
    double y = (x + a/x)/2;
    while (fabs(y - x) > 0.00001) {
        x = y;
        y = (x + a/x)/2;
    }
    return x;
}
```

> **补充解析**
>
> 迭代公式就是求方程 $x^2=a$ 的牛顿迭代：若当前近似为 $x_n$，下一个近似取 $\dfrac{x_n+\dfrac{a}{x_n}}{2}$；初值 $x_0=\dfrac{a}{2}$。原解先由初值算出下一个值 y，然后当 $|y-x|>10^{-5}$ 时反复令 $x=y$ 并重算新的 y，直到相邻两次近似之差不超过 $10^{-5}$，最后返回 x。

![SQRT(80) 迭代序列：x0=40、x1=21、x2=12.4048、x3=9.42695、x4=8.95663、x5=8.94428，差值小于 1e-5 时返回 x5](/images/cpp-review-rework/26-iv01-newton-iteration.webp)

*图：平方根迭代从初值 40 快速收敛，停止时返回更新前的 x，所以打印值略大于真实的 $\sqrt{80}$。*

> **误区**　原解的 `a/2` 先做整数除法。输入 1 时初值为零，下一步会除以零，应改为 `a/2.0`。

### 2. 字符单向链表与元音字母计数
<!-- homework-topic: 字符单向链表与元音字母计数 -->

**原题**　以下程序建立一个字符组成的单向链表，并输出链表中的各种元音字母的个数。程序的一次运行结果如下图所示。请写出 Create 函数和 Show 函数的实现，使程序完整。其中 Create 函数（8 分）和 Show 函数（6 分），共 14 分。

运行结果（第一行为输入的字符串）：

```text
The Old Man and the Sea tells the story of a battle between an aging, experienced fisherman, Santiago, and a large marlin.
元音字母A(a)、E(e)、I(i)、O（o）、U（u）的个数分别为：14,15,5,4,0
```

原卷给出的结构体和主函数如下，CreateList 与 ShowList 的定义由考生补在 `main` 之前：

```cpp
#include <iostream>
using namespace std;

struct Node {
    char data;
    Node *next;
};

int main() {
    Node *head = NULL;
    CreateList(head);
    ShowList(head);
}
```

#### （1）编写 CreateList，建立链表（8 分）

**解答**

```cpp
void CreateList(Node *&head) {
    Node *s, *p;
    s = new Node;
    cin.get(s->data);
    while (s->data != '\n') {
        if (head == NULL)
            head = s;
        else
            p->next = s;
        p = s;
        s = new Node;
        cin.get(s->data);
    }
    p->next = NULL;
    delete s;
    return;
}
```

> **补充解析**
>
> CreateList 采用尾插法：先申请结点 s 并用 `cin.get` 读入第一个字符；只要读到的不是换行符，就把 s 接到链表尾部——若 head 为空，当前结点就是第一个结点，让 head 指向它；否则让尾指针 p 的 next 指向 s。然后执行 `p = s`，让 p 记住新的尾结点，再申请下一个结点 s 继续读入。读到换行字符时退出循环，此时 `p->next = NULL` 给链表封尾，再 `delete s` 释放最后多申请却未使用的结点。

![CreateList 尾插法指针变化：以输入 abc 后回车为例，head 首次指向结点 a，p 依次跟随新结点，最后 p->next 置 NULL 并释放多余的 s](/images/cpp-review-rework/26-iv02-linked-list-create.webp)

*图：尾插法用 head 固定表头、p 跟踪尾结点；每个新字符结点接到 p 之后，换行时封尾并释放未使用的 s。*

> **理解关键**：尾插法必须同时维护两个指针：head 只在空表时赋值一次，之后不再改变；p 每次都要更新到最新尾结点。CreateList 的形参 `Node *&head` 是指针的引用，因此函数内修改 head 能直接影响 main 中的 head；若写成 `Node *head` 按值传递，main 的 head 仍为 NULL。

> **误区**：原解在输入为空行时存在未定义行为——第一次读入就是 `'\n'`，while 循环一次也不执行，p 尚未初始化就执行 `p->next = NULL`。若要健壮处理空输入，应初始化 `p = NULL` 并在封尾前判断 `if (p) p->next = NULL;` 或单独处理空表。另外 `delete s` 只释放多余的空白结点，已入链的结点在程序结束前没有逐个释放。

#### （2）编写 ShowList，统计并输出元音字母个数（6 分）

**解答**

```cpp
void ShowList(Node *head) {
    int acount = 0, ecount = 0, icount = 0, ocount = 0, ucount = 0;
    while (head) {
        switch (head->data) {
            case 'A': case 'a': acount++; break;
            case 'E': case 'e': ecount++; break;
            case 'I': case 'i': icount++; break;
            case 'O': case 'o': ocount++; break;
            case 'U': case 'u': ucount++; break;
        };
        head = head->next;
    }
    cout << "元音字母A(a)、E(e)、I(i)、O（o）、U（u）的个数分别为：\n"
         << acount << ',' << ecount << ',' << icount << ',' << ocount << ',' << ucount << endl;
}
```

> **补充解析**
>
> ShowList 用 head 的局部副本从头遍历，每个结点按 `switch` 判断是否为 A/a、E/e、I/i、O/o、U/u 五个元音字母（大小写都计数），对应计数加 1，最后按题目要求格式输出五个计数。样例字符串逐字符统计得到 14、15、5、4、0。

## 总结

- **先看表达式类型与求值规则**：后缀 `x++` 的值是右值，不能作为 `++` 的操作数；赋值 `x=y` 是表达式而非比较；逻辑 `&&`、`||` 有短路和明确求值顺序，逗号表达式取最后一项。
- **控制流看真实受控语句与边界**：`switch` 缺 `break` 会贯穿；循环条件恒为常量会死循环；冒泡排序内层上界 `j <= n-1-i`、数组遍历边界和整数除法截断都要逐步核对。
- **指针区分“指向的内容”和“指针本身”**：`int *p` 形参只复制指针，`int *&q` 才能修改调用方指针；`*ptr.salary` 因 `.` 优先级高于 `*` 而错误；动态数组要配对 `delete[]`。
- **递归关注调用与回溯顺序**：递归调用后的语句在更深层全部返回后才执行，输入顺序与输出顺序相反；写递归要有终止条件并注意换行、空格等字符细节。

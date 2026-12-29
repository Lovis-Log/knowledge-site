---
slug: "17-final-review-exam-a"
title: "总复习（一）· 2024–2025 学年第一学期期末 A 卷"
summary: "31 道期末试题，附答题纸参考答案与解析，涵盖基础语法、指针、递归和链表。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "12"
tags: ["C++", "期末复习"]
sources: [{"kind": "article", "title": "期末 A 卷原题", "url": "https://drive.google.com/file/d/1viDRzQSZNVUJEv5WjzaVx8cEc9QnTkMf/view?usp=drivesdk"}, {"kind": "article", "title": "答题纸与参考答案、评分标准", "url": "https://drive.google.com/file/d/1qYKLBSJwPw_2BxIu51AUGPvQLjX4nME-/view?usp=drivesdk"}]
---

华南理工大学本科生期末考试，闭卷 120 分钟，满分 100 分。逐题附答题纸参考答案、评分标准和复习解析。答题纸的原答案与原评分标准用正文照录；整理时另加的说明以引用块标出，与原件分开。题意、选项或样例遇到歧义时，在该题下说明。

## 一、单项选择题（20 小题，每小题 1 分，共 20 分）

**答案速查**

| 题号 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | D | A | C | B | B | B | B | A | C | D |

| 题号 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 答案 | D | B | A | C | B | A | B | C | C | D |

**评分标准**：该大题为客观题，每答对一道得1分，答错得0分。

### 1. 合法标识符
<!-- homework-topic: 合法标识符 -->

**原题**　下列哪个选项是 C++ 中的合法标识符？

- A. `2variable`
- B. `int$`
- C. `switch`
- D. `variable2`

**答案：D。**

> **补充说明**
>
> C++ 标识符只能由字母、数字和下划线组成，且首字符不能是数字，也不能与关键字重名。`variable2` 满足全部要求。
>
> A 以数字开头非法；C 中的 `switch` 是语言关键字；B 中的 `$` 不属于标准字符集，仅在部分编译器扩展中放行。

### 2. 枚举类型声明
<!-- homework-topic: 枚举类型声明 -->

**原题**　以下哪个选项是正确的枚举类型声明？

- A. `enum Color { Red, Green, Blue };`
- B. `enum Color red = 0, green = 1, blue = 2;`
- C. `enum { Red, Green, Blue } color;`
- D. `enum Color { 0 Red, 1 Green, 2 Blue };`

**答案：A。**

> **补充说明**
>
> A 声明了一个具名枚举类型 `Color`，三个枚举项默认依次取值 0、1、2，写法规范。B 缺少花括号定义体并误按变量初始化书写，D 把数字放在枚举名之前，二者均为语法错误。
>
> C 在标准 C++ 中也合法，表示定义一个匿名枚举类型并同时声明变量 `color`；题目侧重声明**具名枚举类型**，答题纸参考答案为 A。

### 3. 不返回任何值的函数声明
<!-- homework-topic: 不返回任何值的函数声明 -->

**原题**　以下哪个函数声明表示该函数不返回任何值？

- A. `float func() void;`
- B. `int func(void);`
- C. `void func(void);`
- D. `char func(void);`

**答案：C。**

> **补充说明**
>
> 函数头的最左侧写返回类型，`void` 表示不返回值；参数表里的 `(void)` 表示不接收参数（在 C++ 中与空括号 `()` 等价）。A 在末尾多写 `void` 语法错误，B 与 D 分别返回 `int` 和 `char`。

### 4. 结构体数组声明
<!-- homework-topic: 结构体数组声明 -->

**原题**　以下哪个选项是正确的结构体数组的声明？

- A. `struct Student { int id; string name; }; Student [5] students;`
- B. `struct Student { int id; string name; } students[5];`
- C. `Student students[5] { {1, "Alice"}, {2, "Bob"} };`
- D. `struct Student { int id; string name; }; Student[] students;`

**答案：B。**

> **补充说明**
>
> B 在定义结构体 `Student` 的同时声明了含 5 个元素的数组 `students[5]`，写法完整合法。
>
> C++ 中数组维度的方括号必须紧跟变量名之后，A、D 错把方括号放在类型名后（属 Java/C# 风格）；C 缺少前置的 `Student` 类型定义，不能独立成立。

### 5. 整数除法与浮点除法
<!-- homework-topic: 整数除法与浮点除法 -->

**原题**　执行下面语句序列后，`a`、`b`、`c`、`d` 的值分别为（ ）。

```cpp
double a = 5 / 2;
double b = 5.0 / 2;
int c = 5 / 2;
int d = 5.0 / 2;
```

- A. 2, 2.5, 2, 3
- B. 2, 2.5, 2, 2
- C. 2.5, 2.5, 3, 2
- D. 2.5, 2.5, 3, 3

**答案：B。**

> **补充说明**
>
> 除法种类由**运算符两侧操作数的类型**决定，而不是由左侧接收变量的类型决定：
>
> - `5 / 2` 两侧都是 `int`，先做整数除法得 2，再隐式转为 `double` 存入 a（值为 2.0），直接存入 c 得 2；
> - `5.0 / 2` 含浮点操作数，做浮点除法得 2.5，存入 b 为 2.5；存入 `int` 变量 d 时直接**向零截断**小数部分，得 2 而非四舍五入的 3。

> **误区**：除法种类由运算符两侧操作数决定，而不是看接收变量是否为 `double`；把浮点数存入 `int` 变量是截断而不是四舍五入，负数同样向零截断（如 `-2.5` 转成 `-2`）。

### 6. `if` 后的分号
<!-- homework-topic: if 后的分号 -->

**原题**　执行以下语句将输出（ ）。

```cpp
int grade = 100;
if (grade >= 60);
    cout << "Passed";
cout << " Failed";
```

- A. `Failed`
- B. `PassedFailed`
- C. 语法错误
- D. `Passed`

**答案：B。**

> **补充说明**
>
> `if (grade >= 60);` 末尾多出的分号代表一条**空语句**，`if` 仅控制这个分号。下一行的 `cout << "Passed";` 已经处于 `if` 之外，无论成绩是否及格都会无条件执行，接着再执行 `cout << " Failed";`。
>
> 严格按字符串字面量运行，屏幕实际输出 `Passed Failed`（两词之间有一个空格）；试卷选项 B 写成 `PassedFailed` 是排版省去了空格，按题意选 B。

> **误区**：`if (...)` 后的分号会构成空语句，使后面的 `cout` 脱离 `if` 控制；同样陷阱也出现在 `while`、`for` 条件后多写分号时。答题时要按程序实际控制流判断，不能凭缩进或题面排版猜测。

### 7. `switch` 的贯穿
<!-- homework-topic: switch 的贯穿 -->

**原题**　已知 `char grade = 'A';`，执行以下语句则输出（ ）。

```cpp
switch (grade) {
    case 'A': cout << "A";
    case 'B': cout << "B"; break;
}
```

- A. `A`
- B. `AB`
- C. 语法错误
- D. `B`

**答案：B。**

> **补充说明**
>
> `grade` 为 `'A'`，从 `case 'A'` 进入并输出 A。因为该分支末尾没有 `break`，控制流会直接向下贯穿进入 `case 'B'`，继续输出 B，遇到 `break` 后才跳出 `switch`，最终输出 `AB`。

### 8. 空循环体与随后的语句块
<!-- homework-topic: 空循环体与随后的语句块 -->

**原题**　执行下面的程序后，将输出（ ）。

```cpp
#include <iostream>
using namespace std;

int main() {
    int i = 2024, j = 12, sum1 = 0, sum2 = 0;

    while (--i);
    {
        sum1 += ++i;
    }
    cout << sum1;

    while (j--);
    {
        sum2 += ++j;
    }
    cout << sum2 << endl;
}
```

- A. 10
- B. 01
- C. 编译错误
- D. 这是死循环，无输出

**答案：A。**

> **补充说明**
>
> 两个 `while` 条件括号后面都紧跟分号，循环体都是空语句，下面各自缩进的花括号只是普通复合语句，只执行一次。两段代码的真正差异在于前置与后置自减退出循环时的终值不同：
>
> - 第一段 `while (--i);` 先把 i 减 1 再判断，减到 0 时条件为假立即退出，此时 i = 0；随后的 `sum1 += ++i` 先将 i 增至 1 再累加，输出 1。
> - 第二段 `while (j--);` 先用旧值判断再减 1，当 j 为 0 时判定为假，但自减副作用仍会执行，退出时 j 变成 -1；随后的 `sum2 += ++j` 先将 j 增至 0 再累加，输出 0。
>
> 两次输出之间没有空格，合起来显示 `10`。

> **误区**：`while (j--);` 在 `j` 变为 0 的那次判定中，条件取旧值 0 为假，但后置自减的副作用仍会把 `j` 变成 -1；前置 `--i` 则在判定前完成自减，退出时 `i` 为 0。空循环体与随后缩进的花括号语句块互不相干，花括号只执行一次，不要被缩进误导。

![空循环体分号陷阱：while(--i); 退出时 i=0，while(j--); 退出时 j=-1，拼接输出 10](/images/cpp-review-rework/17-i08-empty-while-trace.webp)

### 9. 结构体初始化
<!-- homework-topic: 结构体初始化 -->

**原题**　以下哪个选项是正确的结构体的初始化？

- A. `struct Student { int id; string name; } student = {1};`
- B. `struct Student { int id; string name; } student = {"Alice", 1};`
- C. `struct Student { int id; string name; } student = {1, "Alice"};`
- D. `struct Student { int id; string name; } student = {"Alice"};`

**答案：C。**

> **补充说明**
>
> 聚合初始化按成员声明顺序一一对应：C 将 1 赋给 `id`、`"Alice"` 赋给 `name`，完全匹配。B 和 D 都试图把字符串字面量赋给首成员 `int id`，无法编译。
>
> 从语言标准看，A 也合法（未提供的 `name` 会默认初始化为空串）；答题纸选 C，因其完整显式地给出了全部成员初值。

### 10. 多维数组声明
<!-- homework-topic: 多维数组声明 -->

**原题**　下列哪个选项是 C++ 中的合法的多维数组声明？

- A. `int array[3][2] = {1, 2, 3, 4, 5, 6, 7};`
- B. `int array[3][] = {1, 2, 3, 4, 5, 6};`
- C. `int array[3][2] = {{1, 2, 3}, {4, 5}, {6}};`
- D. `int array[3][2] = {{1, 2}, {3, 4}, {5, 6}};`

**答案：D。**

> **补充说明**
>
> 声明并初始化二维数组时，只有第一维长度可以省略，第二维必须显式给出，且初值个数不得超过对应维度容量。D 恰好为 3 行 2 列，合法。
>
> A 给出了 7 个初值，超出总容量 6；B 省略了第二维长度；C 第一行给了 3 个初值，超出每行 2 列的上限。

### 11. 逗号运算符
<!-- homework-topic: 逗号运算符 -->

**原题**　以下 C++ 语句将输出（ ）。

```cpp
cout << "（x，y，z）= " << (2024, 12, 26) << endl;
```

- A. `（x，y，z）= (2024, 12, 26)`
- B. `（x，y，z）= (26)`
- C. `（x，y，z）= 2024, 12, 26`
- D. `（x，y，z）= 26`

**答案：D。**

> **补充说明**
>
> 括号里的 `(2024, 12, 26)` 是逗号表达式，从左向右依次求值，整个表达式的结果取最右侧子表达式的值 26。前缀字符串原样打印，因此最终输出 `（x，y，z）= 26`。

### 12. 左移与输出流
<!-- homework-topic: 左移与输出流 -->

**原题**　若有语句 `cout << (4 << 2) << 16 << 2 << endl;`，则显示结果为（ ）。

- A. 42162
- B. 16162
- C. 1162
- D. 编译错误

**答案：B。**

> **补充说明**
>
> 括号内的 `4 << 2` 是按位左移运算，相当于 $4 \times 2^2 = 16$；括号外的 `<<` 是输出流插入运算符，依次紧连着打印 16、16、2（无空格分隔），得到 `16162`。

> **误区**：同一个符号 `<<` 在整数之间是按位左移，在 `cout` 左边时是输出运算符，必须结合上下文区分；移位结果不会再被解释为流操作，`cout << a << b << c` 是从左向右依次插入输出流。

### 13. `sizeof` 指针
<!-- homework-topic: sizeof 指针 -->

**原题**　`char * c = "\103SCUT\tFinal\tExamination\0, 2024Here!";`，则 `sizeof(c)` 的值为（ ）。

- A. 4
- B. 19
- C. 27
- D. 34

**答案：A。**

> **补充说明**
>
> 变量 c 的类型是指针 `char *`，而不是字符数组。`sizeof(c)` 计算的是指针本身占用的字节数，与后面字符串有多长、包含多少转义字符（八进制 `\103`、制表符 `\t`、空字符 `\0`）毫无关系。
>
> 指针大小取决于目标平台：传统 32 位环境为 4 字节（本题选项据此选 A），现代 64 位环境为 8 字节。另外，字符串字面量元素类型为 `const char`，C++11 起已废止向非 const `char *` 的隐式转换，新代码应写作 `const char *c`。

> **误区**：`sizeof(c)` 对指针求的是指针本身大小，不会顺着指针去统计字符串长度；只有 `char c[] = "..."` 的数组名才保留整个数组的字节数。字符转义序列（`\103`、`\t`、`\0`）仍各占一个字符，但在这题里与 `sizeof(c)` 无关；跨平台代码不能写死指针为 4 字节。

### 14. 空 `for` 循环体
<!-- homework-topic: 空 for 循环体 -->

**原题**　执行以下程序语句后，将输出（ ）。

```cpp
int i, sum = 0;
for (i = 1; i <= 1000; i++);
    sum += i;
cout << sum << endl;
```

- A. 500500
- B. 500549
- C. 1001
- D. 1000

**答案：C。**

> **补充说明**
>
> `for` 头部末尾的分号使循环体变成空语句，循环反复把 i 从 1 递增到 1001 才因 `i <= 1000` 为假退出。下一行缩进的 `sum += i;` 并不在循环体内，只在循环结束后执行一次，将 1001 加到 0 上，输出 1001。

### 15. 取地址与解引用
<!-- homework-topic: 取地址与解引用 -->

**原题**　已知 `float f = 2024;`，则以下有编译错误的语句是（ ）。

- A. `cout << f;`
- B. `cout << &* f;`
- C. `cout << & f;`
- D. `cout << *& f;`

**答案：B。**

> **补充说明**
>
> 一元前缀运算符 `&` 与 `*` 从右向左结合。B 中的 `&*f` 会先对 `float` 变量 f 执行解引用 `*f`，但 f 不是指针，直接编译失败。
>
> 相反，D 中的 `*&f` 先取地址 `&f`（类型为 `float *`），再解引用还原为 f 本身，完全合法；C 则打印 f 的内存地址。

### 16. 函数指针与 `void` 函数
<!-- homework-topic: 函数指针与 void 函数 -->

**原题**　已知 `void mythFunc() { cout << "C++ textbook.\n"; }`，则以下错误的调用语句有（ ）。

- A. `*mythFunc();`
- B. `(*&mythFunc)();`
- C. `(*mythFunc)();`
- D. `(&*mythFunc)();`

**答案：A。**

> **补充说明**
>
> 函数调用运算符 `()` 的优先级高于解引用 `*`。A 等价于 `*(mythFunc())`：先调用函数得到 `void` 返回值，再对 `void` 做解引用，必然编译报错。
>
> B、C、D 都先用括号把对函数名/函数指针的变换包起来，再施加 `()`。在 C++ 中，函数名在需要指针处会自动退化为函数指针，解引用函数指针又得到函数本身，因此 `*&mythFunc`、`*mythFunc`、`&*mythFunc` 最终都能正确调用该函数。

> **理解关键**：函数设计符在表达式里会退化为函数指针，而 `*fp` 和 `&fn` 在调用语境下会再次退化回函数地址，所以 `fp()`、`(*fp)()`、`(**fp)()` 调用的是同一个函数；但 `mythFunc()` 会先执行函数调用得到返回值 `void`，再对其解引用就非法了。

### 17. 递归函数
<!-- homework-topic: 递归函数 -->

**原题**　以下哪个选项是正确的递归函数调用？

- A. `int factorial(int n) { return n * factorial(n - 1); }`
- B. `int factorial(int n) { if (n == 0) return 1; else return n * factorial(n - 1); }`
- C. `int factorial(int n) { return n * factorial(n + 1); }`
- D. `int factorial(int n) { return n * factorial; }`

**答案：B。**

> **补充说明**
>
> 正确的递归函数必须同时具备**基准终止条件**和**向基准收缩的递推步**。B 在 `n == 0` 时返回 1，对正整数每次将规模减 1，能正常终止（若要更严谨可防负数输入）。
>
> A 缺少终止条件，C 的参数反向增大且无终止条件，两者都会无限递归导致栈溢出；D 漏写调用参数，试图把函数指针与整数相乘，编译报错。

### 18. 删除单链表结点
<!-- homework-topic: 删除单链表结点 -->

**原题**　有说明语句：

```cpp
struct Node {
    int data;
    Node *next;
};

Node *h, *p, *q, *s;
```

并且 `h` 是单向链表的头指针，`p` 指向链表中的节点，`q` 指向 `*p` 的前驱节点。则删除 `*p` 节点的操作是（ ）。

- A. `q = p; delete p;`
- B. `p = q; delete q;`
- C. `q->next = p->next; delete p;`
- D. `p->next = q->next; delete q;`

**答案：C。**

> **补充说明**
>
> 单链表删除中间结点 `*p` 必须严格分两步：先让前驱结点 `*q` 的 `next` 指针跳过 `*p`、直接指向 `p->next`（即 `q->next = p->next;`），再释放 `*p` 所占堆内存（`delete p;`）。
>
> A 没有修改前驱的 `next` 字段，删除后链表在 q 处断裂；B 和 D 都错删了前驱结点 `*q`。

> **误区**：必须先接后继 `q->next = p->next` 再 `delete p`，顺序反了在读 `p->next` 时会访问已释放内存；如果题目还要求删除后不再使用 `p`，最好把 `p` 置为 `nullptr` 并在调用处避免继续访问指向已删结点的旧指针。

![删除单链表结点 *p 的两步顺序：先令 q->next = p->next 绕过待删结点，再 delete p 释放内存](/images/cpp-review-rework/17-i18-list-delete-node.webp)

### 19. 集合运算与位运算
<!-- homework-topic: 集合运算与位运算 -->

**原题**　设有

```cpp
unsigned M, N;   // 表示两个集合
unsigned x;      // 表示集合元素
```

实现集合运算 `M − N` 的对应表达式是（ ）。

- A. `M | N`
- B. `M & N`
- C. `M & (~N)`
- D. `M | N == N`

**答案：C。**

> **补充说明**
>
> 用无符号整数的每一个二进制位表示集合中对应元素是否存在（1 表示属于、0 表示不属于）时，按位或 `M | N` 对应并集，按位与 `M & N` 对应交集。差集 $M - N$ 要求元素“在 M 中且不在 N 中”，逐位对应 `M & (~N)`：
>
> | 某一位在 M 中 | 某一位在 N 中 | `~N` | `M & (~N)` | 集合含义 |
> | --- | --- | --- | --- | --- |
> | 1 | 0 | 1 | 1 | 仅在 M 中（保留） |
> | 1 | 1 | 0 | 0 | 同时在 M、N 中（剔除） |
> | 0 | 0 | 1 | 0 | 均不在 |
> | 0 | 1 | 0 | 0 | 仅在 N 中 |
>
> 顺带注意，D 中 `==` 优先级高于 `|`，实际按 `M | (N == N)` 分组，并非集合运算。

> **误区**：`~N` 会翻转整型数的全部二进制位，高位补出的 1 不影响 `M & (~N)` 的低位集合，但输出或单独使用时需要限制到有效位数；写集合表达式时应给 `M & (~N)` 加括号，并记住 `==` 的优先级高于按位与、按位或。

### 20. 二维数组声明
<!-- homework-topic: 二维数组声明 -->

**原题**　在 C++ 中，以下哪个选项是正确的二维数组声明？

- A. `int array[5, 10];`
- B. `int array[][] = {1, 2, 3};`
- C. `int array[5] = {1, 2, 3};`
- D. `int array[5][10] = { };`

**答案：D。**

> **补充说明**
>
> D 声明了 5 行 10 列的二维数组，空初始化列表 `{}` 会将全部 50 个元素零初始化为 0。
>
> A 不能在单对方括号里用逗号分隔维度（即使加括号写成 `int array[(5, 10)];` 也只会得到长度为 10 的一维数组）；B 缺少第二维长度；C 是一维数组。

## 二、写出下列程序的执行结果（6 小题，每小题 5 分，共 30 分）

### 1. 选择排序
<!-- homework-topic: 选择排序 -->

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

void swap(int &a, int &b) {
    int temp = a;
    a = b;
    b = temp;
}

void mysteriousFunction(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int minIndex = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[minIndex]) {
                minIndex = j;
            }
        }
        if (minIndex != i) {
            swap(arr[minIndex], arr[i]);
        }
    }
}

int main() {
    const int n = 10;
    int data[n] = {9, 8, 5, 2, 1, 1, 3, 1, 6, 0};

    for (int i = 0; i < n; i++) {
        cout << setw(4) << data[i];
    }
    cout << endl;

    mysteriousFunction(data, n);

    for (int i = 0; i < n; i++) {
        cout << setw(4) << data[i];
    }
    cout << endl;
    return 0;
}
```

**输出：**

```text
   9   8   5   2   1   1   3   1   6   0
   0   1   1   1   2   3   5   6   8   9
```

**评分标准**：每答对一行得3分，所有行完全正确得5分；输出正确，缺或多换行的扣1分；其他酌情给分。

> **补充说明**
>
> `mysteriousFunction` 是标准的**选择排序**：外层每轮在未排序后缀 `arr[i..n-1]` 中找出最小元素的下标 `minIndex`，再通过引用交换把它放到位置 i。
>
> 主函数先按原始顺序打印一行，排序后再按升序打印一行。`setw(4)` 只对紧跟其后的输出项生效，使每个一位数右对齐占 4 列（数字前留 3 个空格）。数组里有三个重复的 1，升序排好后紧挨在一起，不影响输出结果。

![选择排序执行过程：每轮选出未排序区间最小值下标 minIndex 与首元素交换，最终得到升序序列](/images/cpp-review-rework/17-ii01-selection-sort.webp)

### 2. 结构体数组与指针后置自增
<!-- homework-topic: 结构体数组与指针后置自增 -->

```cpp
#include <iostream>
using namespace std;

struct Student {
    int id;
    double score;
};

int main() {
    Student students[5] = {
        {1, 85}, {2, 92}, {3, 78}, {4, 94}, {5, 88}
    };
    Student *ptr = students;

    for (int i = 0; i < 5; ++i) {
        if ((ptr++)->id == 3) {
            (ptr - 1)->score = 95;
            break;
        }
    }

    ptr = students;
    for (int i = 0; i < 5; ++i) {
        cout << "Student " << (ptr++)->id << ": " << (ptr - 1)->score << endl;
    }

    return 0;
}
```

**输出：**

```text
Student 1: 85
Student 2: 92
Student 3: 95
Student 4: 94
Student 5: 88
```

**评分标准**：每答对一行得1分，所有行完全正确得5分；输出正确，缺或多换行的扣1分；其他酌情给分。

> **补充说明**
>
> 理解本题的关键是 `(ptr++)->id` 的两步动作：表达式先返回 `ptr` 原先指向元素的 `id`，同时把 `ptr` 向后移动一个结构体单元。
>
> 因此，当第一个循环判断到 `id == 3`（即 `students[2]`）时，`ptr` 已经指向下一个元素 `students[3]`，必须用 `(ptr - 1)->score = 95` 回退一格才能修改 3 号学生的成绩，随后 `break` 退出查找。第二个循环将 `ptr` 重置回数组首地址，利用同样机制逐个输出五名学生信息。

![指针后置自增访问结构体：命中 id 等于 3 时 ptr 已指向第 4 个元素，需由 ptr-1 回写第 3 个元素](/images/cpp-review-rework/17-ii02-ptr-postinc-struct.webp)

> **理解关键**：后置自增表达式的值是自增前的旧值，`ref = ptr; (ptr++)->id` 等价于先取 `ptr->id` 再把 `ptr` 加一，所以循环体里 `ptr` 已经指向下一个元素。命中 `id == 3` 时要用 `(ptr - 1)->score` 或提前保存命中指针来修改刚访问过的学生，第二个循环也要把 `ptr` 重置回 `students` 才能从头输出。

> **误区**：第二个循环的 `cout << ... << (ptr++)->id << ": " << (ptr - 1)->score` 依赖 `<<` 运算符自左向右的求值顺序（C++17 起已明确规定 `<<` 左操作数先于右操作数完成求值与副作用，因此在现代 C++ 中结果完全确定；但在早期的 C++98/11 标准中属于未指明求值顺序，工程代码应拆分成清晰的两步）。

### 3. 结构体指针、指针引用与动态内存
<!-- homework-topic: 结构体指针、指针引用与动态内存 -->

```cpp
#include <iostream>
using namespace std;

struct Employee {
    int id;
    double salary;
};

void modifySalary(Employee *emp, double newSalary) {
    if (emp != nullptr) {
        emp->salary = newSalary;
    }
}

void printEmployeeInfo(const Employee *emp) {
    if (emp == nullptr) {
        cout << "Employee info is invalid." << endl;
    } else {
        cout << "Employee ID: " << emp->id << ", Salary: " << emp->salary << endl;
    }
}

void modifyEmployee(Employee *&empRef, int newId) {
    if (empRef != nullptr) {
        empRef->id = newId;
    }
}

int main() {
    Employee *employee = new Employee{101, 50000};
    printEmployeeInfo(employee);

    modifySalary(employee, 55000);
    printEmployeeInfo(employee);

    modifyEmployee(employee, 102);
    printEmployeeInfo(employee);

    delete employee;
    return 0;
}
```

**输出：**

```text
Employee ID: 101, Salary: 50000
Employee ID: 101, Salary: 55000
Employee ID: 102, Salary: 55000
```

**评分标准**：每答对一行得2分，所有行完全正确得5分；输出正确，缺或多换行的扣1分；其他酌情给分。

> **补充说明**
>
> `new Employee{101, 50000}` 在堆区分配并初始化了一个 `Employee` 对象，此后全部操作都指向这同一个堆对象。
>
> `modifySalary` 接收指针值副本，通过 `emp->salary` 直接改写堆对象的薪水为 55000；`modifyEmployee` 接收指针引用 `Employee *&`，函数体内同样只是改写堆对象的 `id` 为 102，并未修改指针 `employee` 本身的指向。三次打印依次反映对象状态的演变，程序末尾用 `delete employee` 释放堆内存。

> **误区**：无论形参是 `Employee *` 还是 `Employee *&`，通过 `->` 改的都是同一个堆对象；`Employee *&` 的额外能力是允许函数内写 `emp = new Employee...` 改变调用方指针的指向，本题并未这样做。堆对象只 `new` 一次、只 `delete` 一次，不能按函数调用次数重复释放。

![堆对象生命周期与指针传参：三个函数中的指针均指向堆区同一个 Employee 对象](/images/cpp-review-rework/17-ii03-heap-struct-ref.webp)

### 4. 函数指针
<!-- homework-topic: 函数指针 -->

```cpp
#include <iostream>
using namespace std;

int add(int a, int b) {
    return a + b;
}

int subtract(int a, int b) {
    return a - b;
}

int multiply(int a, int b) {
    return a * b;
}

int calculate(int (*op)(int, int), int a, int b) {
    return op(a, b);
}

int main() {
    int (*p)(int, int);

    p = &add;
    cout << calculate(p, 2023, 1) << endl;

    p = *subtract;
    cout << calculate(p, 2025, 1) << endl;

    p = *&multiply;
    cout << calculate(p, 1012, 2) << endl;

    return 0;
}
```

**输出：**

```text
2024
2024
2024
```

**评分标准**：每答对一行得2分，所有行完全正确得5分；输出正确，缺或多换行的扣1分；其他酌情给分。

> **补充说明**
>
> 变量 p 是指向“接收两个 `int` 并返回 `int` 的函数”的函数指针。C++ 允许函数名在赋值处自动转换为函数指针，对函数指针解引用后仍可再次退化为同一函数地址，因此三种看似花哨的写法都指向对应函数：
>
> | 赋值语句 | 等价指向 | 调用计算 | 输出 |
> | --- | --- | --- | --- |
> | `p = &add;` | `add` 的地址 | $2023 + 1$ | `2024` |
> | `p = *subtract;` | 退化为指针后解引用，再退化为 `subtract` 地址 | $2025 - 1$ | `2024` |
> | `p = *&multiply;` | 取地址再解引用，再退化为 `multiply` 地址 | $1012 \times 2$ | `2024` |

### 5. 静态局部变量
<!-- homework-topic: 静态局部变量 -->

```cpp
#include <iostream>
using namespace std;

int add(int &, int &);
void printSumAndProduct(int, int);

int main() {
    int x = 1, y = 2;
    int sum = add(x, y);
    cout << "Sum: " << sum << endl;

    printSumAndProduct(x, y);
    printSumAndProduct(x, y);
    printSumAndProduct(x, y);
    return 0;
}

int add(int &a, int &b) {
    static int count = 0;
    cout << "Function add called " << ++count << " times." << endl;
    return a + b;
}

void printSumAndProduct(int x, int y) {
    static int sum = 0, product = 1;
    sum += x + y;
    product *= x * y;
    cout << "Sum: " << sum << ", Product: " << product << endl;
}
```

**输出：**

```text
Function add called 1 times.
Sum: 3
Sum: 3, Product: 2
Sum: 6, Product: 4
Sum: 9, Product: 8
```

**评分标准**：每答对一行得1分，所有行完全正确得5分；输出正确，缺或多换行的扣1分；其他酌情给分。

> **补充说明**
>
> 函数内的 `static` 局部变量只在第一次进入函数时初始化，函数返回后不会销毁，而是把最新数值保留到下一次调用。
>
> `add(x, y)` 仅调用一次：静态变量 `count` 先自增为 1 并打印提示，返回 $1 + 2 = 3$，随后 `main` 打印 `Sum: 3`。接着三次调用 `printSumAndProduct(1, 2)`，每轮都让静态 `sum` 增加 $1 + 2 = 3$、静态 `product` 乘以 $1 \times 2 = 2$：
>
> | 调用次序 | 静态 `sum` | 静态 `product` | 输出行 |
> | --- | --- | --- | --- |
> | 第 1 次 | $0 + 3 = 3$ | $1 \times 2 = 2$ | `Sum: 3, Product: 2` |
> | 第 2 次 | $3 + 3 = 6$ | $2 \times 2 = 4$ | `Sum: 6, Product: 4` |
> | 第 3 次 | $6 + 3 = 9$ | $4 \times 2 = 8$ | `Sum: 9, Product: 8` |

> **理解关键**：`static` 局部变量的初始化只在第一次进入函数时执行一次，存储期持续到整个程序结束，因此三次调用共享同一份 `sum` 与 `product`；普通局部变量（如 `main` 的 `x`、`y`）每次调用都会重新创建。`add` 中的静态 `count` 与 `printSumAndProduct` 中的静态变量各自独立，互不影响。

### 6. 嵌套循环与条件累加
<!-- homework-topic: 嵌套循环与条件累加 -->

```cpp
#include <iostream>
using namespace std;

int main() {
    int count = 0;

    for (int i = 1; i <= 5; ++i) {
        int temp = 0;
        for (int j = 1; j <= i; ++j) {
            if (j % 2 == 0) {
                temp += 2;
            } else {
                temp += 3;
            }
        }
        count += temp;
        if (i % 2 == 0) {
            count -= 1;
        }
    }

    cout << "Total count: " << count << endl;
    return 0;
}
```

**输出：**

```text
Total count: 37
```

**评分标准**：回答完全正确得 5 分，不正确为 0 分。

> **补充说明**
>
> 外层每轮都会把 `temp` 重置为 0；内层按 `j = 1..i` 累加（j 为奇数加 3、为偶数加 2），累加进 `count` 后，若外层行号 i 是偶数再把 `count` 减 1。
>
> | 外层 i | 内层 `temp` 各项累加 | `count += temp` | 偶数修正后 `count` |
> | --- | --- | --- | --- |
> | 1 | $3$ | 3 | 3 |
> | 2 | $3 + 2 = 5$ | 8 | 7（减 1） |
> | 3 | $3 + 2 + 3 = 8$ | 15 | 15 |
> | 4 | $3 + 2 + 3 + 2 = 10$ | 25 | 24（减 1） |
> | 5 | $3 + 2 + 3 + 2 + 3 = 13$ | 37 | 37 |
>
> 最终输出 `Total count: 37`。

## 三、根据题目要求填空（15 空，每空 2 分，共 30 分）

**答案速查**

| 空号 | 答案 |
| --- | --- |
| (1) | `int findMax(int arr[], int index, int size, int currentMax)` |
| (2) | `arr = new int[n]` |
| (3) | `cin >> arr[i]` |
| (4) | `return currentMax` |
| (5) | `return findMax(arr, index + 1, size, tempMax)` |
| (6) | `isPalindrome(num)` |
| (7) | `sumOfDigits(num)` |
| (8) | `return original == reversed` |
| (9) | `return 0` |
| (10) | `n % 10 + sumOfDigits(n / 10)` |
| (11) | `new ListNode` |
| (12) | `return head` |
| (13) | `tail->next = list2` |
| (14) | `head = head->next` |
| (15) | `printList(mergedList)` |

**评分标准**：每答对 1 题得 2 分；答对每小题的大部分，可以给 1 分；其他酌情给分。（注意：本类题目有的答案有可能有多样性或不同表达方式，只要符合题意即可给分，这里仅给出部分可能的答案，其他正确答案可由阅卷老师依据编译器运行结果给出评分。）

### 1. 递归求数组最大值
<!-- homework-topic: 递归求数组最大值 -->

**原题**　下面的程序包含一个递归函数，用于找出一个整数数组中的最大值。运行示例：

```text
Enter the number of the elements of the array: 10
Enter the elements of the array: 3 2 1 5 6 4 9 7 8 0
The maximum value in the array is: 9
```

请根据程序功能及运行示例，将横线处的语句补充完整。

```cpp
#include <iostream>
using namespace std;

____(1)____; // No hint.

int main() {
    int n;
    cout << "Enter the number of the elements of the array: ";
    cin >> n;

    int *arr;
    ____(2)____; // 开辟动态数组

    cout << "Enter the elements of the array: ";
    for (int i = 0; i < n; ++i) {
        ____(3)____; // No hint.
    }

    // Assume the first element is the max initially
    int maxVal = findMax(arr, 1, n, arr[0]);
    cout << "The maximum value in the array is: " << maxVal << endl;

    return 0;
}

int findMax(int arr[], int index, int size, int currentMax) {
    if (index >= size) {
        ____(4)____; // No hint.
    } else {
        int tempMax = (arr[index] > currentMax) ? arr[index] : currentMax;
        ____(5)____; // No hint.
    }
}
```

**答案：**

1. `int findMax(int arr[], int index, int size, int currentMax)`
2. `arr = new int[n]`
3. `cin >> arr[i]`
4. `return currentMax`
5. `return findMax(arr, index + 1, size, tempMax)`

> **补充说明**
>
> `findMax` 的定义位于 `main` 之后，因此空 (1) 必须提前给出函数原型声明（横线后已有分号，答案不再重复写分号）。空 (2) 用 `new int[n]` 按运行期输入的 n 动态开辟数组，空 (3) 逐个读入元素。
>
> 递归设计上，主函数先把首元素 `arr[0]` 当作初始最大值传入，再从下标 `index = 1` 开始向右推进：每层先比较 `arr[index]` 与 `currentMax` 得到 `tempMax`，再把 `index + 1` 和 `tempMax` 传给下一层（空 5）；当 `index >= size` 说明全部元素已扫描完毕，直接返回 `currentMax`（空 4）。

![递归求数组最大值过程：从 index=1 携带 currentMax 逐项向右比较，至 index==10 直接返回 9](/images/cpp-review-rework/17-iii01-findmax-recursion.webp)

> **误区**：主函数直接读取 `arr[0]`，隐含前提为 $n \ge 1$；若输入 $n = 0$ 会越界访问。另外原程序在结束前未写 `delete[] arr;`，实际工程中动态数组应配对释放。

### 2. 回文数与各位数字之和
<!-- homework-topic: 回文数与各位数字之和 -->

**原题**　下面的程序用于判断一个给定的整数是否为回文数，并计算其各位数字之和。运行示例：

```text
Enter a number: 123454321
123454321 is a palindrome.
Sum of digits: 25
```

```cpp
#include <iostream>
using namespace std;

// Function to check if a number is a palindrome
bool isPalindrome(long n);

// Function to calculate the sum of digits of a number
long sumOfDigits(long n);

int main() {
    long num;
    cout << "Enter a number: ";
    cin >> num;

    bool result = ____(6)____;
    if (result) {
        cout << num << " is a palindrome." << endl;
    } else {
        cout << num << " is not a palindrome." << endl;
    }

    long sum = ____(7)____;
    cout << "Sum of digits: " << sum << endl;

    return 0;
}

bool isPalindrome(long n) {
    if (n < 0) return false; // Negative numbers cannot be palindromes
    if (n <= 9) return true; // Single digit numbers are always palindromes

    long reversed = 0;
    long original = n;
    while (n > 0) {
        reversed = reversed * 10 + n % 10;
        n /= 10;
    }

    ____(8)____; // return statements
}

long sumOfDigits(long n) {
    if (n == 0) {
        ____(9)____;
    }

    return ____(10)____;
}
```

**答案：**

6. `isPalindrome(num)`
7. `sumOfDigits(num)`
8. `return original == reversed`
9. `return 0`
10. `n % 10 + sumOfDigits(n / 10)`

> **补充说明**
>
> 空 (6) 与空 (7) 分别在 `main` 中调用两个已声明函数。
>
> `isPalindrome` 先排除负数并直接放行一位数，随后用 `original` 备份原值，循环剥离 n 的最低位拼接到 `reversed` 末尾；循环结束时 n 已归零，因此空 (8) 必须拿 `original` 与 `reversed` 比较。`sumOfDigits` 则按递归拆分：基准 `n == 0` 返回 0（空 9），其余情形返回个位 `n % 10` 加上剩余高位之和 `sumOfDigits(n / 10)`（空 10）。

> **误区**：空 (8) 若写成 `return n == reversed`，此时 `n` 已经被拆到 0，非零数都会被误判成非回文；负数要先排除，否则 `-121` 反转后符号丢失会被误判。递归求各位和的基准是 `n == 0` 返回 0，写成返回 1 会让所有结果多 1。

![回文数判定与递归求各位和双过程：左为循环逆序拼数，右为递归剥离末位累加](/images/cpp-review-rework/17-iii02-palindrome-digits.webp)

### 3. 合并两个有序链表
<!-- homework-topic: 合并两个有序链表 -->

**原题**　以下程序将两个已经排序的链表合并为一个升序链表。如果两个链表的某个位置上的元素相等，则保留任意一个。运行示例：

```text
List 1: 1 2 4 7 9 88
List 2: 1 3 4 10 17 90
Merged List: 1 1 2 3 4 4 7 9 10 17 88 90
```

```cpp
#include <iostream>
using namespace std;

// Define the node structure for the linked list
struct ListNode {
    int val;
    ListNode *next;
};

// Function to create a new node
ListNode *createNode(int value) {
    ListNode *newNode = ____(11)____;
    newNode->val = value;
    newNode->next = nullptr;
    return newNode;
}

// Function to create a linked list from an array
ListNode *createList(int arr[], int size) {
    ListNode *head = nullptr;
    ListNode *tail = nullptr;
    for (int i = 0; i < size; i++) {
        ListNode *newNode = createNode(arr[i]);
        if (head == nullptr) {
            head = newNode;
            tail = newNode;
        } else {
            tail->next = newNode;
            tail = newNode;
        }
    }
    ____(12)____;
}

// Function to merge two sorted lists
ListNode *mergeTwoLists(ListNode *list1, ListNode *list2) {
    ListNode dummy;
    ListNode *tail = &dummy;

    while (list1 && list2) {
        if (list1->val < list2->val) {
            tail->next = list1;
            list1 = list1->next;
        } else {
            tail->next = list2;
            list2 = list2->next;
        }
        tail = tail->next;
    }

    if (list1) {
        tail->next = list1;
    } else {
        ____(13)____;
    }

    return dummy.next;
}

// Function to print the linked list
void printList(ListNode *head) {
    while (head) {
        cout << head->val << " ";
        head = head->next;
    }
    cout << endl;
}

// Function to delete the linked list and free memory
void deleteList(ListNode *head) {
    while (head) {
        ListNode *temp = head;
        ____(14)____;
        delete temp;
    }
}

int main() {
    int list1Array[] = {1, 2, 4, 7, 9, 88};
    int list2Array[] = {1, 3, 4, 10, 17, 90};
    int list1Size = sizeof(list1Array) / sizeof(list1Array[0]);
    int list2Size = sizeof(list2Array) / sizeof(list2Array[0]);

    ListNode *list1 = createList(list1Array, list1Size);
    ListNode *list2 = createList(list2Array, list2Size);

    cout << "List 1: ";
    printList(list1);
    cout << "List 2: ";
    printList(list2);

    ListNode *mergedList = mergeTwoLists(list1, list2);

    cout << "Merged List: ";
    ____(15)____;

    deleteList(mergedList);
    return 0;
}
```

**答案：**

11. `new ListNode`
12. `return head`
13. `tail->next = list2`
14. `head = head->next`
15. `printList(mergedList)`

> **补充说明**
>
> 五个空分别落在链表全生命周期的五个关键环节：
>
> - **建结点与建表**：空 (11) 在堆上分配新结点 `new ListNode`，随后填充字段；空 (12) 在尾插法循环结束后返回链表头指针 `head`。
> - **哑结点归并**：`mergeTwoLists` 用栈上的哑结点 `dummy` 省去对空结果表的特判，`tail` 始终指向结果链尾；`while` 退出时至少有一条链表走完，若 `list1` 已空，空 (13) 一次性将 `list2` 剩余部分整段接到 `tail->next`。
> - **释放与输出**：空 (14) 必须在 `delete temp` 之前先执行 `head = head->next` 保存后继地址，否则释放后再读 `head->next` 会出错；空 (15) 调用 `printList(mergedList)` 输出合并后的链表。

![哑结点合并两个有序链表过程：双指针逐一比较接入 tail->next，循环结束后整段接上剩余链表](/images/cpp-review-rework/17-iii03-merge-lists.webp)

> **理解关键**：题干虽写“元素相等则保留任意一个”，但运行示例与参考代码实际上**保留了全部重复值**（1 和 4 在合并结果中均出现两次）。原因在于相等时 `list1->val < list2->val` 为假，本轮只推进了 `list2`，`list1` 中的同值结点会在下一轮被接进结果链。若真要去重，需同时推进两条链表并释放被舍弃的结点。

## 四、按题目要求编写程序（2 小题，每小题 10 分，共 20 分）

### 1. 矩阵加法
<!-- homework-topic: 矩阵加法 -->

**原题**　下面的程序实现两个矩阵的加法运算。程序中包含输入矩阵、输出矩阵和矩阵加法的函数。`main` 提示用户输入矩阵 A 和 B 的元素，计算它们的和存入 `result`，最后输出 `result`。请在答题卡上补充 `inputMatrix`、`outputMatrix`、`mergeArrays` 的定义（答题纸上不需抄写预处理指令、`using namespace std;`、常量 `m`、`n` 的定义及主函数）。

运行示例：

```text
矩阵A:
输入矩阵，共3行4列:
1 1 1 1
2 2 2 2
3 3 3 3
矩阵B:
输入矩阵，共3行4列:
4 4 4 4
5 5 5 5
6 6 6 6
输出矩阵:
5 5 5 5
7 7 7 7
9 9 9 9
```

```cpp
#include <iostream>
using namespace std;

const int m = 3; // 矩阵的行数
const int n = 4; // 矩阵的列数

void inputMatrix(int matrix[m][n], int m, int n);
void outputMatrix(const int matrix[m][n], int m, int n);
void addMatrices(const int A[m][n], const int B[m][n], int result[m][n], int m, int n);

int main() {
    int A[m][n], B[m][n], result[m][n]; // 定义两个m by n的矩阵和一个结果矩阵

    cout << "矩阵A:" << endl;
    inputMatrix(A, m, n); // 输入矩阵A

    cout << "矩阵B:" << endl;
    inputMatrix(B, m, n); // 输入矩阵B

    addMatrices(A, B, result, m, n); // 矩阵加法

    outputMatrix(result, m, n); // 输出结果矩阵

    return 0;
}
```

**参考答案：**

```cpp
// 请在此处完成输入矩阵的函数inputMatrix的定义
// 以下行正确给 3 分，其他酌情给分。
void inputMatrix(int matrix[m][n], int m, int n) {
    cout << "输入矩阵，共" << m << "行" << n << "列：" << endl;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            cin >> matrix[i][j];
        }
    }
}

// 请在此处完成输出矩阵的函数outputMatrix的定义
// 以下行正确给 3 分，其他酌情给分。
void outputMatrix(const int matrix[m][n], int m, int n) {
    cout << "输出矩阵：" << endl;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            cout << matrix[i][j] << " ";
        }
        cout << endl;
    }
}

// 请在此处完成矩阵加法的函数addMatrices的定义
// 以下行正确给 4 分，其他酌情给分。
void addMatrices(const int A[m][n], const int B[m][n], int result[m][n], int m, int n) {
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            result[i][j] = A[i][j] + B[i][j];
        }
    }
}
```

**评分标准**：具体评分标准如程序内的注释所示，其他情况可酌情给分。（注意：本类题目的答案具有多样性，只要符合题意即可给分，这里仅给出了其中一份可能的答案，其他答案可由阅卷老师依据实际代码综合给出评分。）

> **补充说明**
>
> 三个函数都以双重循环按行主序遍历二维数组：`inputMatrix` 逐行读入元素；`outputMatrix` 在每行末尾换行；`addMatrices` 对同位置元素求和写入 `result[i][j]`。只读矩阵形参均带 `const` 修饰，防止函数内部误改输入数据；需要写入的 `matrix` 与 `result` 则不加 `const`。

> **关键结论**：原卷存在两处微小差异，答题时需留意。第一，题干正文误将第三个函数写作 `mergeArrays`，但已给出的函数声明与 `main` 调用均使用 `addMatrices`，实现时必须以 `addMatrices` 为准。第二，运行示例截图中的提示冒号为半角 `:`，答题纸参考代码里写作全角 `：`，两处均按原件保留，不影响逻辑。

### 2. 志愿服务时数统计
<!-- homework-topic: 志愿服务时数统计 -->

**原题**　学习雷锋精神——志愿服务时数统计系统。要求：

1. 定义 `Volunteer` 结构体，包含姓名和累计服务时数；
2. 编写 `void addServiceHours(Volunteer& volunteer, int hours)`，为指定志愿者增加时数；
3. 编写 `void printVolunteerService(const Volunteer& volunteer)`，打印志愿者信息；
4. 在 `main` 中创建志愿者列表，模拟添加时数；
5. 打印每位志愿者的信息，并计算总服务时数。

运行示例：

```text
Volunteer: 小明, Service Hours: 50
Volunteer: 小军, Service Hours: 100
Volunteer: 小华, Service Hours: 30
Total service hours: 180
```

```cpp
#include <iostream>
#include <string>
using namespace std;

// Define the structure for a volunteer
struct Volunteer {
    string name;
    int serviceHours;
};

void addServiceHours(Volunteer &volunteer, int hours);
void printVolunteerService(const Volunteer &volunteer);

int main() {
    // Create an array of volunteers
    Volunteer volunteers[3] = {
        {"小明", 0},
        {"小军", 0},
        {"小华", 0}
    };

    // Simulate adding service hours
    addServiceHours(volunteers[0], 50);
    addServiceHours(volunteers[1], 80);
    addServiceHours(volunteers[2], 30);
    addServiceHours(volunteers[1], 20);

    // Print each volunteer's service information
    for (int i = 0; i < 3; ++i) {
        printVolunteerService(volunteers[i]);
    }

    // Calculate and print the total service hours
    int totalServiceHours = 0;
    for (int i = 0; i < 3; ++i) {
        totalServiceHours += volunteers[i].serviceHours;
    }
    cout << "Total service hours: " << totalServiceHours << endl;

    return 0;
}
```

**参考答案：**

```cpp
// 请在此处给出函数void addServiceHours(Volunteer& volunteer, int hours)的定义，用于为指定志愿者增加服务时数。
// 以下行正确给 5 分，其他酌情给分。
void addServiceHours(Volunteer &volunteer, int hours) {
    volunteer.serviceHours += hours;
}

// 请在此处给出函数void printVolunteerService(const Volunteer& volunteer)的定义，用于打印志愿者的服务信息。
// 以下行正确给 5 分，其他酌情给分。
void printVolunteerService(const Volunteer &volunteer) {
    cout << "Volunteer: " << volunteer.name << ", Service Hours: " << volunteer.serviceHours << endl;
}
```

**评分标准**：具体评分标准如程序内的注释所示，其他情况可酌情给分。（注意：本类题目的答案具有多样性，只要符合题意即可给分，这里仅给出了其中一份可能的答案，其他答案可由阅卷老师依据实际代码综合给出评分。）

> **补充说明**
>
> `addServiceHours` 采用非 `const` 引用形参，才能让 `volunteer.serviceHours += hours` 直接修改数组中的原结构体对象（若漏写 `&` 变成值传递，修改只落在副本上，打印出来全为 0）。`printVolunteerService` 采用 `const` 引用，既避免拷贝 `string` 成员的开销，又保证只读安全。
>
> | 志愿者 | 累加记录 | 最终时数 |
> | --- | --- | --- |
> | 小明 | $+50$ | 50 |
> | 小军 | $+80, +20$ | 100 |
> | 小华 | $+30$ | 30 |
> | **合计** | $50 + 100 + 30$ | **180** |

> **误区**：要修改结构体数组中的元素，形参必须写成 `Volunteer &volunteer`，漏掉 `&` 后加时数只作用在副本上；只读输出用 `const Volunteer &` 可以避免拷贝并防止误改。多位同名学生按姓名匹配时会全部累加，题目示例的“小军”两条记录正好都落进同一元素。

## 总结

- **追踪控制流**：在 `if` 和循环条件后先找真正受控制的语句。多写的分号可能使循环体变成空语句，`switch` 缺少 `break` 时会继续执行下一分支。
- **区分变量的生存期和修改范围**：静态局部变量在两次调用之间保留值。结构体按值传递只改副本，需要更新原记录时用引用。
- **链表操作先保留后继**：归并时让尾指针接上被选中的结点，删除结点前保存 `next`，释放后不得继续通过旧指针访问。

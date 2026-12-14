---
slug: "17-final-review-exam-a"
title: "总复习（一）· 2024–2025 学年第一学期期末 A 卷"
summary: "31 道期末试题，附答题纸参考答案与解析，涵盖基础语法、指针、递归和链表。"
updatedAt: "2026-12-14"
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
|---|---|---|---|---|---|---|---|---|---|---|
| 答案 | D | A | C | B | B | B | B | A | C | D |

| 题号 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|
| 答案 | D | B | A | C | B | A | B | C | C | D |

**评分标准**：该大题为客观题，每答对一道得1分，答错得0分。

### 1. 合法标识符

**原题**　下列哪个选项是 C++ 中的合法标识符？

- A. `2variable`
- B. `int$`
- C. `switch`
- D. `variable2`

**答案：D。**

> **补充说明**　`variable2` 以字母开头，后续可包含数字。`2variable` 不能作为标识符，`switch` 是关键字。`int$` 中的 `$` 只在某些编译器扩展下可用。

### 2. 枚举类型声明

**原题**　以下哪个选项是正确的枚举类型声明？

- A. `enum Color { Red, Green, Blue };`
- B. `enum Color red = 0, green = 1, blue = 2;`
- C. `enum { Red, Green, Blue } color;`
- D. `enum Color { 0 Red, 1 Green, 2 Blue };`

**答案：A。**

> **补充说明**　A 声明了一个名为 `Color` 的枚举类型，枚举项默认从 0 开始，语法正确。B 把枚举项写成变量初始化的形式，语法错误。D 在枚举项前加数字，语法错误。
>
> C 也符合标准 C++ 语法，声明匿名枚举并定义变量 `color`。若要求声明**具名**枚举类型，则选 A。答题纸给出的答案为 A。

### 3. 不返回任何值的函数声明

**原题**　以下哪个函数声明表示该函数不返回任何值？

- A. `float func() void;`
- B. `int func(void);`
- C. `void func(void);`
- D. `char func(void);`

**答案：C。**

> **补充说明**　返回类型为 `void` 表示不返回值；A 的返回类型写法本身非法；B、D 分别返回 `int`、`char`。

### 4. 结构体数组声明

**原题**　以下哪个选项是正确的结构体数组的声明？

- A. `struct Student { int id; string name; }; Student [5] students;`
- B. `struct Student { int id; string name; } students[5];`
- C. `Student students[5] { {1, "Alice"}, {2, "Bob"} };`
- D. `struct Student { int id; string name; }; Student[] students;`

**答案：B。**

> **补充说明**　B 定义结构体类型的同时声明数组 `students[5]`。A 和 D 把方括号写在变量名之前。C 若要成立，须先定义 `Student` 类型。

### 5. 整数除法与浮点除法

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

> **易错点**　**补充说明**　`5 / 2` 的两个操作数都是 `int`，先做整数除法得 2，再转换成 `double`，所以 `a` 是 2.0；`5.0 / 2` 是浮点除法，`b` 是 2.5；`c` 是整数除法，得 2；`d` 把 2.5 赋给 `int`，向零截断得 2。

### 6. `if` 后的分号

**原题**　执行以下语句将输出（ ）。

```cpp
int grade = 100;
if ( grade >= 60 );
       cout << "Passed";
cout << " Failed";
```

- A. `Failed`
- B. `PassedFailed`
- C. 语法错误
- D. `Passed`

**答案：B。**

> **易错点**　**补充说明**　`if (grade >= 60);` 中的分号是空语句，`if` 的条件成立时只执行这个空语句；后面的 `cout << "Passed";` 与 `if` 无关，总会执行；再输出 `" Failed"`。实际输出是 `Passed Failed`（中间有一个空格），选项 B 写作 `PassedFailed` 是排版省略了空格，按题意选 B。

### 7. `switch` 的贯穿

**原题**　已知 `char grade = 'A';`，执行以下语句则输出（ ）。

```cpp
switch ( grade )
{
    case 'A' : cout << "A";
    case 'B' : cout << "B"; break;
}
```

- A. `A`
- B. `AB`
- C. 语法错误
- D. `B`

**答案：B。**

> **易错点**　**补充说明**　`case 'A'` 后没有 `break`，执行完 `cout << "A"` 会继续执行 `case 'B'` 的语句，输出 `B`，然后遇到 `break` 退出。

### 8. 空循环体与随后的语句块

**原题**　执行下面的程序后，将输出（ ）。

```cpp
#include <iostream>
using namespace std;
int main()
{
    int i = 2024, j = 12, sum1 = 0, sum2 = 0;
    while (--i) ;
    {
        sum1 += ++i;
    }
    cout << sum1;
    while (j--) ;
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

> **补充说明**　`while (--i) ;` 的循环体是空语句，`i` 从 2024 递减到 0 时条件为假，循环结束，此时 `i == 0`；紧随其后的 `{ sum1 += ++i; }` 是一个普通语句块，只执行一次，`++i` 使 `i` 变为 1，`sum1` 变为 1。接着 `while (j--) ;` 让 `j` 从 12 递减到 -1 时条件为假（`j--` 先用 0 判断，再自减），循环结束；后面的语句块执行一次，`++j` 使 `j` 变为 0，`sum2` 仍为 0。因此输出 `1` 和 `0`，连起来是 `10`。

### 9. 结构体初始化

**原题**　以下哪个选项是正确的结构体的初始化？

- A. `struct Student { int id; string name; } student = {1};`
- B. `struct Student { int id; string name; } student = {"Alice", 1};`
- C. `struct Student { int id; string name; } student = {1, "Alice"};`
- D. `struct Student { int id; string name; } student = {"Alice"};`

**答案：C。**

> **补充说明**　`{1, "Alice"}` 按成员顺序分别初始化 `id` 和 `name`。B 和 D 都试图用字符串字面量初始化 `int id`。A 也合法，省略的 `name` 会初始化为空字符串。答题纸选 C，C 显式给出了两个成员的初值。

### 10. 多维数组声明

**原题**　下列哪个选项是 C++ 中的合法的多维数组声明？

- A. `int array[3][2] = {1, 2, 3, 4, 5, 6, 7};`
- B. `int array[3][] = {1, 2, 3, 4, 5, 6};`
- C. `int array[3][2] = {{1, 2, 3}, {4, 5}, {6}};`
- D. `int array[3][2] = {{1, 2}, {3, 4}, {5, 6}};`

**答案：D。**

> **补充说明**　D 正好 3 行 2 列。A 给了 7 个初值，超过 6 个元素；B 第二维不能省略；C 第一行给了 3 个初值，超过每行 2 个元素。

### 11. 逗号运算符

**原题**　以下 C++ 语句将输出（ ）。

```cpp
cout << "（x，y，z）= " << (2024, 12, 26) << endl;
```

- A. `（x，y，z）= (2024, 12, 26)`
- B. `（x，y，z）= (26)`
- C. `（x，y，z）= 2024, 12, 26`
- D. `（x，y，z）= 26`

**答案：D。**

> **补充说明**　括号中的 `(2024, 12, 26)` 是逗号表达式，从左到右计算，整个表达式的值是最后一个值 26；字符串本身是 `（x，y，z）= `，所以输出 `（x，y，z）= 26`。

### 12. 左移与输出流

**原题**　若有语句 `cout << (4 << 2) << 16 << 2 << endl;`，则显示结果为（ ）。

- A. 42162
- B. 16162
- C. 1162
- D. 编译错误

**答案：B。**

> **补充说明**　`(4 << 2)` 把 4 左移 2 位，得 16；随后依次输出整数 16 和 2，结果是 `16162`。

### 13. `sizeof` 指针

**原题**　`char * c = "\103SCUT\tFinal\tExamination\0, 2024Here!";`，则 `sizeof(c)` 的值为（ ）。

- A. 4
- B. 19
- C. 27
- D. 34

**答案：A。**

> **关键结论**　**补充说明**　`sizeof(c)` 取指针类型的大小，具体字节数由目标平台决定。常见的 32 位环境取 4，常见的 64 位环境取 8。题中八进制转义 `\103`、制表符 `\t` 和空字符 `\0` 都属于字符串字面量的内容。
>
> 字符串字面量的元素类型是 `const char`。早期 C++ 曾允许一种已弃用的隐式转换，可用 `char *` 接收，C++11 删除了该转换。按现行规则应声明为 `const char *c`，再观察目标平台上的指针大小。

### 14. 空 `for` 循环体

**原题**　执行以下程序语句后，将输出（ ）。

```cpp
int i, sum = 0;
for ( i = 1; i <= 1000; i++ ) ;
      sum += i;
cout << sum << endl;
```

- A. 500500
- B. 500549
- C. 1001
- D. 1000

**答案：C。**

> **易错点**　**补充说明**　`for` 后面的分号表示循环体是空语句，循环只做 `i++`，结束时 `i == 1001`；后面的 `sum += i;` 只执行一次，`sum` 从 0 变成 1001。

### 15. 取地址与解引用

**原题**　已知 `float f = 2024;`，则以下有编译错误的语句是（ ）。

- A. `cout << f;`
- B. `cout << &* f;`
- C. `cout << & f;`
- D. `cout << *& f;`

**答案：B。**

> **补充说明**　`f` 是 `float` 变量，不是指针，不能对它做解引用 `*f`；`&*f` 先算 `*f`，因此编译错误。`&f` 取 `f` 的地址；`*&f` 先取地址再解引用，等价于 `f`。

### 16. 函数指针与 `void` 函数

**原题**　已知 `void mythFunc() { cout << "C++ textbook.\n"; }`，则以下错误的调用语句有（ ）。

- A. `*mythFunc();`
- B. `(*&mythFunc)();`
- C. `(*mythFunc)();`
- D. `(&*mythFunc)();`

**答案：A。**

> **关键结论**　**补充说明**　`mythFunc()` 返回 `void`，对 `void` 值做 `*` 解引用是非法的，所以 A 错。B 先取函数地址再解引用，得到函数本身；C 中函数名会转换为函数指针，`*mythFunc` 又得到函数；D 先 `*mythFunc` 得到函数，再 `&` 取地址——这些形式最终都能调用函数。C、D 虽然写法绕，但符合 C++ 的函数指针规则。

### 17. 递归函数

**原题**　以下哪个选项是正确的递归函数调用？

- A. `int factorial(int n) { return n * factorial(n - 1); }`
- B. `int factorial(int n) { if (n == 0) return 1; else return n * factorial(n - 1); }`
- C. `int factorial(int n) { return n * factorial(n + 1); }`
- D. `int factorial(int n) { return n * factorial; }`

**答案：B。**

> **补充说明**　B 有终止条件 `n == 0`，递归规模每次减 1，能正常结束。A 没有终止条件，会无限递归；C 规模递增，也停不下来；D 把函数名当值参与乘法，类型错误。

### 18. 删除单链表结点

**原题**　有说明语句：

```cpp
struct Node { int data; Node * next; };
Node *h, *p, *q, *s;
```

并且 `h` 是单向链表的头指针，`p` 指向链表中的节点，`q` 指向 `*p` 的前驱节点。则删除 `*p` 节点的操作是（ ）。

- A. `q = p; delete p;`
- B. `p = q; delete q;`
- C. `q->next = p->next; delete p;`
- D. `p->next = q->next; delete q;`

**答案：C。**

> **补充说明**　删除 `*p` 要先把前驱 `q` 的 `next` 指向 `p` 的后继，即 `q->next = p->next`，再释放 `p`。A 只删除了 `p`，没有修改前驱指针，链表会断；B、D 删除的是 `q`，不是 `p`。

### 19. 集合运算与位运算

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

> **理解关键**　**补充说明**　并集为 `M | N`，交集为 `M & N`。差集保留 `M` 中为 1 且 `N` 中为 0 的位，因此是 `M & (~N)`。D 中 `==` 优先于 `|`，表达式实际分组为 `M | (N == N)`。

### 20. 二维数组声明

**原题**　在 C++ 中，以下哪个选项是正确的二维数组声明？

- A. `int array[5, 10];`
- B. `int array[][] = {1, 2, 3};`
- C. `int array[5] = {1, 2, 3};`
- D. `int array[5][10] = { };`

**答案：D。**

> **补充说明**　D 声明 5 行 10 列的二维数组，空初始化列表使元素全部为 0。A 的数组界限不能直接写逗号表达式。在逗号表达式外加括号，即 `int array[(5, 10)];`，才会得到长度为 10 的一维数组。B 缺少第二维长度，C 是一维数组。

## 二、写出下列程序的执行结果（6 小题，每小题 5 分，共 30 分）

### 1. 选择排序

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

> **补充说明**　`mysteriousFunction` 是选择排序：每一轮在未排序区间找最小值，与区间首元素交换。第一行按原顺序输出，每个数占 4 个字符宽；排序后第二行升序。重复的 1 保持相对顺序不影响结果。

### 2. 结构体数组与指针后置自增

```cpp
#include <iostream>
using namespace std;

struct Student {
    int id;
    double score;
};

int main() {
    Student students[5] = { {1, 85}, {2, 92}, {3, 78}, {4, 94}, {5, 88} }, * ptr = students;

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

> **补充说明**　`(ptr++)->id` 先用当前 `ptr` 访问 `id`，再让 `ptr` 后移。当访问到 `id == 3` 时，`ptr` 已经指向第 4 个元素，所以用 `(ptr - 1)->score = 95` 修改第 3 个学生的成绩，然后 `break`。第二个循环重新把 `ptr` 指向数组首元素，按同样方式输出；此时第 3 个学生的成绩已经是 95。

### 3. 结构体指针、指针引用与动态内存

```cpp
#include <iostream>
using namespace std;

struct Employee {
    int id;
    double salary;
};

void modifySalary(Employee* emp, double newSalary) {
    if (emp != nullptr) {
        emp->salary = newSalary;
    }
}

void printEmployeeInfo(const Employee* emp) {
    if (emp == nullptr) {
        cout << "Employee info is invalid." << endl;
    }
    else {
        cout << "Employee ID: " << emp->id << ", Salary: " << emp->salary << endl;
    }
}

void modifyEmployee(Employee*& empRef, int newId) {
    if (empRef != nullptr) {
        empRef->id = newId;
    }
}

int main() {
    Employee* employee = new Employee{ 101, 50000 };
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

> **补充说明**　`new Employee{101, 50000}` 动态创建一个对象；`modifySalary` 通过指针修改 `salary`；`modifyEmployee` 的参数是“指针的引用”`Employee*&`，但函数体只修改 `empRef->id`，并没有改变指针本身。三次输出依次反映这些修改。最后 `delete employee` 释放动态对象。

### 4. 函数指针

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

> **补充说明**　`p` 是函数指针。`p = &add` 取 `add` 的地址；`p = *subtract` 中函数名先转换为函数指针，再解引用得到函数，赋给 `p` 后仍指向 `subtract`；`p = *&multiply` 先取地址再解引用，等价于 `multiply`。三次调用分别计算 `2023 + 1`、`2025 - 1`、`1012 * 2`，都得 2024。

### 5. 静态局部变量

```cpp
#include <iostream>
using namespace std;

int add(int&, int&);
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

int add(int& a, int& b) {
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

> **补充说明**　`add` 只被调用一次，静态局部变量 `count` 从 0 变成 1，输出 `1 times.`，并返回 `1 + 2 = 3`，所以 `main` 先输出 `Sum: 3`。`printSumAndProduct` 被调用三次，它的静态局部变量 `sum`、`product` 在函数返回后仍然保留：每次 `sum += 3`，`product *= 2`，于是依次得到 `3/2`、`6/4`、`9/8`。

### 6. 嵌套循环与条件累加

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
            }
            else {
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

> **补充说明**　内层循环对 `j = 1..i` 累加：奇数位置加 3，偶数位置加 2。逐个 `i` 计算：
>
> | `i` | `temp` | 累加后 `count` | 偶数修正后 `count` |
> |---|---|---|---|
> | 1 | 3 | 3 | 3 |
> | 2 | 3 + 2 = 5 | 8 | 7 |
> | 3 | 3 + 2 + 3 = 8 | 15 | 15 |
> | 4 | 3 + 2 + 3 + 2 = 10 | 25 | 24 |
> | 5 | 3 + 2 + 3 + 2 + 3 = 13 | 37 | 37 |
>
> 所以最后输出 37。

## 三、根据题目要求填空（15 空，每空 2 分，共 30 分）

**答案速查**

| 空号 | 答案 |
|---|---|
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

int main()
{
    int n;
    cout << "Enter the number of the elements of the array: ";
    cin >> n;
    int* arr;
    ____(2)____; // 开辟动态数组
    cout << "Enter the elements of the array: ";
    for (int i = 0; i < n; ++i)
    {
        ____(3)____; // No hint.
    }
    // Assume the first element is the max initially
    int maxVal = findMax(arr, 1, n, arr[0]);
    cout << "The maximum value in the array is: " << maxVal << endl;

    return 0;
}

int findMax(int arr[], int index, int size, int currentMax)
{
    if (index >= size)
    {
        ____(4)____; // No hint.
    }
    else
    {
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

> **补充说明**　空 (1) 是函数声明，`findMax` 在 `main` 之前被调用，必须先声明；原卷横线后已有分号，所以答案本身不再写分号。空 (2) 用 `new int[n]` 按输入规模分配动态数组。空 (3) 读入第 `i` 个元素。递归函数从 `index = 1` 开始，因为 `arr[0]` 已经作为初始最大值传入；当 `index >= size` 时，所有元素都比较完，返回当前最大值；否则比较 `arr[index]` 与 `currentMax`，把较大者作为新的 `currentMax`，递归处理 `index + 1`。

> **易错点**　程序假定 `n >= 1`；如果输入 `n = 0`，`arr[0]` 会越界访问。题面没有要求处理空数组。

### 2. 回文数与各位数字之和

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

int main()
{
    long num;
    cout << "Enter a number: ";
    cin >> num;
    bool result = ____(6)____;
    if (result)
    {
        cout << num << " is a palindrome." << endl;
    }
    else
    {
        cout << num << " is not a palindrome." << endl;
    }

    long sum = ____(7)____;
    cout << "Sum of digits: " << sum << endl;

    return 0;
}

bool isPalindrome(long n)
{
    if (n < 0) return false; // Negative numbers cannot be palindromes
    if (n <= 9) return true; // Single digit numbers are always palindromes

    long reversed = 0;
    long original = n;
    while (n > 0)
    {
        reversed = reversed * 10 + n % 10;
        n /= 10;
    }

    ____(8)____; // return statements
}

long sumOfDigits(long n)
{
    if (n == 0)
        ____(9)____;

    return ____(10)____;
}
```

**答案：**

6. `isPalindrome(num)`
7. `sumOfDigits(num)`
8. `return original == reversed`
9. `return 0`
10. `n % 10 + sumOfDigits(n / 10)`

> **补充说明**　空 (6) 调用回文判断函数，结果存入 `bool result`。空 (7) 调用求各位数字和的函数。`isPalindrome` 先用 `original` 保存原数，循环把 `n` 的各位逆序拼成 `reversed`，最后比较 `original == reversed`。`sumOfDigits` 的递归基是 `n == 0` 时返回 0；否则返回个位数 `n % 10` 加上 `n / 10` 的各位和。例如 `123454321` 的各位和是 25，逆序后仍是自身，因此是回文数。

### 3. 合并两个有序链表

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
struct ListNode
{
    int val;
    ListNode* next;
};

// Function to create a new node
ListNode* createNode(int value)
{
    ListNode* newNode = ____(11)____;
    newNode->val = value;
    newNode->next = nullptr;
    return newNode;
}

// Function to create a linked list from an array
ListNode* createList(int arr[], int size)
{
    ListNode* head = nullptr;
    ListNode* tail = nullptr;
    for (int i = 0; i < size; i++)
    {
        ListNode* newNode = createNode(arr[i]);
        if (head == nullptr)
        {
            head = newNode;
            tail = newNode;
        }
        else
        {
            tail->next = newNode;
            tail = newNode;
        }
    }
    ____(12)____;
}

// Function to merge two sorted lists
ListNode* mergeTwoLists(ListNode* list1, ListNode* list2)
{
    ListNode dummy;
    ListNode* tail = &dummy;

    while (list1 && list2)
    {
        if (list1->val < list2->val)
        {
            tail->next = list1;
            list1 = list1->next;
        }
        else
        {
            tail->next = list2;
            list2 = list2->next;
        }
        tail = tail->next;
    }

    if (list1)
    {
        tail->next = list1;
    }
    else
    {
        ____(13)____;
    }

    return dummy.next;
}

// Function to print the linked list
void printList(ListNode* head)
{
    while (head)
    {
        cout << head->val << " ";
        head = head->next;
    }
    cout << endl;
}

// Function to delete the linked list and free memory
void deleteList(ListNode* head)
{
    while (head)
    {
        ListNode* temp = head;
        ____(14)____;
        delete temp;
    }
}

int main()
{
    int list1Array[] = { 1, 2, 4, 7, 9, 88 };
    int list2Array[] = { 1, 3, 4, 10, 17, 90 };
    int list1Size = sizeof(list1Array) / sizeof(list1Array[0]);
    int list2Size = sizeof(list2Array) / sizeof(list2Array[0]);

    ListNode* list1 = createList(list1Array, list1Size);
    ListNode* list2 = createList(list2Array, list2Size);

    cout << "List 1: ";
    printList(list1);
    cout << "List 2: ";
    printList(list2);

    ListNode* mergedList = mergeTwoLists(list1, list2);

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

> **补充说明**　空 (11) 创建结点，随后给 `val` 和 `next` 赋值。空 (12) 返回头指针。合并时让 `tail` 从哑结点 `dummy` 开始，每次把较小的表头接到 `tail` 后面，再推进该表。当第一条链表耗尽时，空 (13) 接上第二条链表的剩余部分。空 (14) 在释放当前结点前先记录后继，空 (15) 输出合并结果。

> **理解关键**　题干写「保留任意一个」，样例和参考程序均保留重复值。两表头相等时，程序这一轮选第二条链表，第一条链表的同值结点还能在后续轮次接入，所以样例的 1 和 4 均各有两个。若要求一对相等结点只保留一个，须同时推进两条链表并妥善释放被丢弃的结点。

## 四、按题目要求编写程序（2 小题，每小题 10 分，共 20 分）

### 1. 矩阵加法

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

int main()
{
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
void inputMatrix(int matrix[m][n], int m, int n)
{
    cout << "输入矩阵，共" << m << "行" << n << "列：" << endl;
    for (int i = 0; i < m; i++)
    {
        for (int j = 0; j < n; j++)
        {
            cin >> matrix[i][j];
        }
    }
}

// 请在此处完成输出矩阵的函数outputMatrix的定义
// 以下行正确给 3 分，其他酌情给分。
void outputMatrix(const int matrix[m][n], int m, int n)
{
    cout << "输出矩阵：" << endl;
    for (int i = 0; i < m; i++)
    {
        for (int j = 0; j < n; j++)
        {
            cout << matrix[i][j] << " ";
        }
        cout << endl;
    }
}

// 请在此处完成矩阵加法的函数addMatrices的定义
// 以下行正确给 4 分，其他酌情给分。
void addMatrices(const int A[m][n], const int B[m][n], int result[m][n], int m, int n)
{
    for (int i = 0; i < m; i++)
    {
        for (int j = 0; j < n; j++)
        {
            result[i][j] = A[i][j] + B[i][j];
        }
    }
}
```

**评分标准**：具体评分标准如程序内的注释所示，其他情况可酌情给分。（注意：本类题目的答案具有多样性，只要符合题意即可给分，这里仅给出了其中一份可能的答案，其他答案可由阅卷老师依据实际代码综合给出评分。）

> **补充说明**　运行示例是原卷截图，图中「矩阵A:」「输入矩阵，共3行4列:」「输出矩阵:」的冒号都是半角；答题纸代码里对应的提示字符串写作全角「：」。两处分别按各自原件保留，字形略有差别，不影响运行结果。

> **补充说明**　三个函数都是对二维数组做双重循环。`inputMatrix` 逐行逐列读入；`outputMatrix` 每输出一行后换行；`addMatrices` 对应位置相加。`const` 修饰输入矩阵，表示函数不会修改它们；`result` 不是 `const`，因为要写入。

> **补充说明**　题目正文写的是“补充函数 `inputMatrix`、`outputMatrix`、`mergeArrays` 的定义”，但给出的声明和参考答案中的函数名是 `addMatrices`。这是题面的一处笔误，答题时应以声明和 `main` 中的调用 `addMatrices` 为准。

### 2. 志愿服务时数统计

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
struct Volunteer
{
    string name;
    int serviceHours;
};

void addServiceHours(Volunteer& volunteer, int hours);
void printVolunteerService(const Volunteer& volunteer);

int main()
{
    // Create an array of volunteers
    Volunteer volunteers[3] =
    {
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
    for (int i = 0; i < 3; ++i)
    {
        printVolunteerService(volunteers[i]);
    }

    // Calculate and print the total service hours
    int totalServiceHours = 0;
    for (int i = 0; i < 3; ++i)
    {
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
void addServiceHours(Volunteer& volunteer, int hours)
{
    volunteer.serviceHours += hours;
}

// 请在此处给出函数void printVolunteerService(const Volunteer& volunteer)的定义，用于打印志愿者的服务信息。
// 以下行正确给 5 分，其他酌情给分。
void printVolunteerService(const Volunteer& volunteer)
{
    cout << "Volunteer: " << volunteer.name << ", Service Hours: " << volunteer.serviceHours << endl;
}
```

**评分标准**：具体评分标准如程序内的注释所示，其他情况可酌情给分。（注意：本类题目的答案具有多样性，只要符合题意即可给分，这里仅给出了其中一份可能的答案，其他答案可由阅卷老师依据实际代码综合给出评分。）

> **补充说明**　`addServiceHours` 的参数是引用，函数内对 `volunteer.serviceHours` 的修改会直接影响数组中的元素；`printVolunteerService` 用 `const` 引用，避免拷贝，同时保证不修改志愿者信息。小军先加 80 再加 20，累计 100；总时数 50 + 100 + 30 = 180。

## 小结

这份卷子覆盖了 C++ 基础语法中最容易出错的几类点：整数除法与类型转换、`if`/`while`/`for` 后面多写一个分号造成的空语句、`switch` 忘记 `break` 的贯穿、逗号表达式、函数指针的多种等价写法、静态局部变量的生命周期，以及递归的终止条件和链表删除结点的先后顺序。程序填空部分要特别注意“函数先声明后使用”、动态数组的 `new`、递归的基准情形，以及链表操作中“先改指针、再释放结点”的顺序。

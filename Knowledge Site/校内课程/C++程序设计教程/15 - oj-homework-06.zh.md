---
slug: "15-oj-homework-06"
title: "第六次作业（单链表、结构体与位运算）"
summary: "多项式乘积、大数相加、链表归并、元音统计、职工退休、四边形判定、最高分、复数运算与移位补码。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "10"
sources:
  - kind: article
    title: "本组作业原件（Google Drive）"
    url: "https://drive.google.com/drive/folders/10lcQUC0l4xxyYtA_IcXXiK1pKqgrEvbd"
---

截止 2026-12-06 ｜ A–J 共 10 题

## A

<!-- homework-topic: 单链表多项式乘法 -->

> **题目**　**单链表多项式乘法**
>
> 用单链表表示一元多项式，每个结点保存系数、指数和后继指针。计算两个多项式的乘积：各项交叉相乘，系数相乘、指数相加；合并同指数项，删除系数为0的项，按指数递减输出。
>
> **输入**
>
> 每组先输入n、m，再依次输入第一个多项式的n组"系数 指数"及第二个多项式的m组数据，各自按指数递减排列。0≤n,m≤100，n+m≥1；同一多项式内指数互异；系数绝对值≤1000；0≤指数≤1000；结果系数在long long范围内。读取到文件结束。
>
> **输出**
>
> 每组先输出结果项数，随后每行输出一项的“系数 指数”，按指数递减排列。零多项式只输出0。
>
> **样例输入**
>
> ```text
> 2 2
> 2 1
> 1 0
> 3 2
> -1 0
> ```
>
> **样例输出**
>
> ```text
> 4
> 6 3
> 3 2
> -2 1
> -1 0
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

struct node {
    long long coefficient;
    int exponent;
    node* next;
};

void append(node*& head, node*& tail, long long c, int e) {
    node* p = new node;
    p->coefficient = c;
    p->exponent = e;
    p->next = nullptr;

    if (head == nullptr) {
        head = p;
        tail = p;
    } else {
        tail->next = p;
        tail = p;
    }
}

node* list(int n) {
    node* head = nullptr;
    node* tail = nullptr;

    for (int i = 0; i < n; i++) {
        long long c;
        int e;
        cin >> c >> e;
        append(head, tail, c, e);
    }

    return head;
}

node* multiply(node* a, node* b) {
    long long sum[2001] = {0};

    for (node* p = a; p != nullptr; p = p->next) {
        for (node* q = b; q != nullptr; q = q->next) {
            int e = p->exponent + q->exponent;
            sum[e] += p->coefficient * q->coefficient;
        }
    }

    node* head = nullptr;
    node* tail = nullptr;

    for (int i = 2000; i >= 0; i--) {
        if (sum[i] != 0) {
            append(head, tail, sum[i], i);
        }
    }

    return head;
}

void destroy(node* head) {
    while (head != nullptr) {
        node* p = head;
        head = head->next;
        delete p;
    }
}

int main() {
    int n, m;

    while (cin >> n >> m) {
        node* a = list(n);
        node* b = list(m);
        node* c = multiply(a, b);

        int count = 0;
        for (node* p = c; p != nullptr; p = p->next) {    // 遍历链表
            count++;
        }
        cout << count << endl;

        for (node* p = c; p != nullptr; p = p->next) {
            cout << p->coefficient << " " << p->exponent << endl;
        }

        destroy(a);
        destroy(b);
        destroy(c);
    }

    return 0;
}
```

**解析**

如果一边交叉相乘、一边往结果链表里有序插入并合并同类项，每次都要查位置、改指针，抵消成 $0$ 时还要额外删结点，代码既长又容易断链。题目明确给出 $0 \le \text{指数} \le 1000$，因此乘积项的指数一定落在 $0 \sim 2000$ 之间。

程序抓住这个上界，开出「指数桶」数组 `sum[2001]`：双重遍历 `a` 与 `b`，把每对乘积的系数累加到对应的指数桶中；随后从 `2000` 倒序扫回 `0`，仅对非零桶尾插建链——一次解决**同类项合并、零项剔除、指数降序**三件事。

![单链表多项式乘法：交叉相乘 → 指数桶合并 → 倒序重建](/images/cpp-oj11/oj15-a-poly-mul-list.webp)

当两个多项式相乘有正负抵消项（如 $(x + 1)(x - 1)$ 的一次项 `sum[1]` 归零）或一方为空多项式时，倒序扫描会自动跳过零桶，结果链表为空、`count` 为 $0$，正好只输出一行 `0`。时间复杂度 $O(nm + 2000)$，在 $n, m \le 100$ 下非常充裕。

> **易错点**：桶数组长度必须是 `2001`（覆盖下标 $0 \sim 2000$）并用 `= {0}` 清零；尾插函数 `append` 的 `head`、`tail` 必须传指针引用 `node*&`，否则空链插入首结点时无法改写调用方指针；系数全程用 `long long` 防止累加溢出；每组结束须对三条结果链表全部调用 `destroy`，且释放时先备份 `p = head`、再后移 `head`、最后 `delete p`。

> **理解关键**：两多项式相乘最多产生 $nm$ 项，真正把问题化简的是指数上界 $1000$，它让乘积指数固定在 $[0, 2000]$，于是用一个定长桶数组就能同时完成合并同类项、删零项和按指数降序建链，不必在链表上做有序插入。

## B

<!-- homework-topic: 大整数相加 -->

> **题目**　**大整数相加**
>
> 将两个非负十进制整数的每一位数字存入单向链表，从个位开始逐位相加并处理进位，按高位到低位输出结果。不得直接用基本整数类型保存整个大整数。
>
> **输入**
>
> 每组一行两个非负整数，每个整数长度为1～500位，无前导0，但整数0本身除外。读取到文件结束。
>
> **输出**
>
> 每组输出一行两个整数的和，无前导0。
>
> **样例输入**
>
> ```text
> 12345678901234567890 98765432109876543210
> 999 1
> ```
>
> **样例输出**
>
> ```text
> 111111111011111111100
> 1000
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

struct node {
    int data;
    node* next;
};

node* list(string s) {
    node* head = nullptr;

    for (int i = 0; i < s.size(); i++) {
        node* p = new node;
        p->data = s[i] - '0';     // 将字符转化为整数
        p->next = head;
        head = p;
    }

    return head;
}

node* add(node* a, node* b) {
    node* head = nullptr;
    int carry = 0;                // 进位定义在 while 外部，因为每轮循环要用上轮算出的 carry

    while (a != nullptr || b != nullptr || carry != 0) {
        int sum = carry;

        if (a != nullptr) {
            sum += a->data;
            a = a->next;
        }

        if (b != nullptr) {
            sum += b->data;
            b = b->next;
        }

        node* p = new node;
        carry = sum / 10;
        p->data = sum % 10;

        p->next = head;
        head = p;
    }

    return head;
}

void destroy(node* head) {
    while (head != nullptr) {
        node* p = head;
        head = head->next;
        delete p;
    }
}

int main() {
    string s1, s2;

    while (cin >> s1 >> s2) {
        node* a;
        node* b;
        a = list(s1);
        b = list(s2);

        node* c = add(a, b);

        for (node* p = c; p != nullptr; p = p->next) {
            cout << p->data;
        }
        cout << endl;

        destroy(a);
        destroy(b);
        destroy(c);
    }

    return 0;
}
```

**解析**

大整数最长 500 位，只能按位存入链表模拟竖式加法。单向链表只能顺着 `next` 往后走，而加法要从个位往高位算、输出又要从高位往低位打——程序用**两次头插法**干净地化解了这个方向矛盾，不必额外写反转链表或开栈。

![大整数链表相加：两次头插法完成「逆序相加 → 正序输出」](/images/cpp-oj11/oj15-b-bigint-head-insert.webp)

以 `999 + 1` 为例追踪循环，可以清楚看到不等长输入和最高位残留进位是如何自然衔接的：

| 轮次 | `a` 当前位 | `b` 当前位 | 入轮 `carry` | `sum` | 头插写入位 | 出轮 `carry` | 结果链表 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `9` | `1` | `0` | `10` | `0` | `1` | `0` |
| 2 | `9` | 空 | `1` | `10` | `0` | `1` | `0 → 0` |
| 3 | `9` | 空 | `1` | `10` | `0` | `1` | `0 → 0 → 0` |
| 4 | 空 | 空 | `1` | `1` | `1` | `0` | `1 → 0 → 0 → 0` |

> **易错点**：`carry` 必须定义在 `while` 外部以跨轮传递；循环条件绝不能漏掉 `|| carry != 0`，否则 `999 + 1` 第 4 轮不会执行，结果会错成 `000`。另外 `carry = sum / 10` 与 `p->data = sum % 10` 都基于原始 `sum`，切忌先改写 `sum`；`if (a != nullptr)` 和 `if (b != nullptr)` 两个判断也不能省，两条链表长度不等时，较短的一条会在中途提前变成空指针。

> **理解关键**：输入字符串是高位在前，`list` 用头插法把高位压到链表尾部，得到「个位在表头」的链表，正好迎合从低位开始加的顺序；`add` 再用一次头插把每位结果压到新表头，于是输出时又恢复高位在前。两次头插把「逆序计算」和「正序输出」统一成同一套指针操作，不需要额外反转或栈。总时间与空间复杂度都是 $O(|s_1| + |s_2|)$。

## C

<!-- homework-topic: 有序链表归并计数 -->

> **题目**　**有序链表归并计数**
>
> 两条单链表中的记录均包含编号和数量，编号分别严格递增。合并为一条编号递增的链表：只在一条链表中出现的编号直接保留，相同编号的数量相加，相加结果为0时删除该编号。
>
> **输入**
>
> 每组先输入n、m，随后输入第一条链表的n组“编号 数量”，再输入第二条链表的m组记录。0≤n,m≤1000，n+m≥1；编号范围1～1000000；同一链表内编号严格递增；数量为绝对值不超过10000的非零整数。
>
> **输出**
>
> 每组先输出合并后的结点数，再按编号递增逐行输出"编号 数量"。空结果只输出0。
>
> **样例输入**
>
> ```text
> 3 4
> 1 5
> 3 2
> 8 7
> 2 4
> 3 -2
> 6 1
> 8 3
> ```
>
> **样例输出**
>
> ```text
> 4
> 1 5
> 2 4
> 6 1
> 8 10
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

struct node {
    int id;
    int num;
    node* next;
};

void append(node*& head, node*& tail, int id, int num) {
    node* p = new node;
    p->id = id;
    p->num = num;
    p->next = nullptr;

    if (head == nullptr) {          // 写两个 ==
        head = p;
        tail = p;
    } else {
        tail->next = p;
        tail = p;
    }
}

node* list(int n) {
    node* head = nullptr;
    node* tail = nullptr;

    for (int i = 0; i < n; i++) {
        int id, num;
        cin >> id >> num;
        append(head, tail, id, num);
    }

    return head;
}

void clear(node* head) {
    while (head != nullptr) {
        node* temp = head;
        head = head->next;
        delete temp;
    }
}

int main() {
    int n, m;

    while (cin >> n >> m) {
        node* headA = list(n);
        node* headB = list(m);

        node* a = headA;
        node* b = headB;

        node* head = nullptr;
        node* tail = nullptr;
        int count = 0;

        while (a != nullptr || b != nullptr) {         // 双指针法
            if (a == nullptr) {
                append(head, tail, b->id, b->num);     // 考虑了其中一个指针一开始就为空的情况，否则访问空指针 ->id 会报错
                b = b->next;
                count++;
            } else if (b == nullptr) {
                append(head, tail, a->id, a->num);
                a = a->next;
                count++;
            } else if (a->id > b->id) {
                append(head, tail, b->id, b->num);
                b = b->next;
                count++;
            } else if (a->id < b->id) {
                append(head, tail, a->id, a->num);
                a = a->next;
                count++;
            } else {
                int sum = a->num + b->num;

                if (sum != 0) {
                    append(head, tail, a->id, sum);
                    count++;                           // a 和 b 指向 next 不能放进这个小 if，因为无论 sum 是否为 0，a、b 都要往后走
                }                                      // 不需要写 sum == 0 的删除逻辑，直接不插入即可
                a = a->next;
                b = b->next;
            }
        }

        cout << count << endl;
        for (node* p = head; p != nullptr; p = p->next) {
            cout << p->id << " " << p->num << endl;
        }

        clear(headA);             // 不能写 clear(a)，因为 a、b 在循环后一定变成了 nullptr
        clear(headB);             // 让 a、b 负责移动，headA、headB 负责保留链表起点以释放内存
        clear(head);
    }
}
```

**解析**

两条输入链表已经各自按编号严格递增，因此直接用双指针 `a`、`b` 线性归并，时间复杂度 $O(n + m)$。遇到编号相同的结点时，先求和 `sum`，仅当 `sum != 0` 才尾插进结果链并递增 `count`；和为 $0$ 时直接跳过，把「合并后再删结点」化简为「根本不插入」。

![有序单链表双指针归并、同号抵消与表头留守释放](/images/cpp-oj11/oj15-c-merge-sorted-lists.webp)

主循环的 5 个互斥分支完整覆盖了所有指针组合：

| 分支条件 | 含义 | 结果链动作 | 游标推进 |
| --- | --- | --- | --- |
| `a == nullptr` | A 链已空，只剩 B 链 | 尾插 `b`，`count++` | `b` 后移 |
| `b == nullptr` | B 链已空，只剩 A 链 | 尾插 `a`，`count++` | `a` 后移 |
| `a->id > b->id` | B 当前编号更小 | 尾插 `b`，`count++` | `b` 后移 |
| `a->id < b->id` | A 当前编号更小 | 尾插 `a`，`count++` | `a` 后移 |
| `a->id == b->id` | 两边编号相同 | 仅 `sum != 0` 时尾插并 `count++` | `a`、`b` 同时后移 |

> **易错点**：判空分支必须排在比较 `id` 之前，否则任意一链为空时解引用 `->id` 会立刻崩溃；`a`、`b` 后移必须写在 `if (sum != 0)` 之外，否则抵消为 $0$ 时两个游标原地踏步陷入死循环；循环结束时 `a`、`b` 已走成空指针，释放原链表必须传一直留守表头的 `headA` 和 `headB`。`count` 也只在真正尾插时递增，`sum == 0` 的编号不计入结点数。

> **理解关键**：两条输入链表已经有序，所以比较当前表头就决定了结果中的下一个编号，不需要重新排序；编号相同时「先在合并时判断 `sum != 0`，为零就不插入」，把容易出错的摘结点删除改成了简单的跳过，指针连接次数也更少。

## D

<!-- homework-topic: 链表统计元音 -->

> **题目**　**链表统计元音**
>
> 按输入顺序将字符存入单向链表，统计A、E、I、O、U五种元音字母的数量，统计不区分大小写。非元音字符不计数。
>
> **输入**
>
> 输入一行字符，长度为0～100，可含空格、数字和标点。
>
> **输出**
>
> 固定输出五行，依次为A、E、I、O、U的数量，每行格式为"字母: 数量"，冒号后一个空格。
>
> **样例输入**
>
> ```text
> An apple a day keeps the doctor away.
> ```
>
> **样例输出**
>
> ```text
> A: 6
> E: 4
> I: 0
> O: 2
> U: 0
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

struct node {
    char ch;
    node* next;
};

void append(node*& head, node*& tail, char ch) {
    node* p = new node;
    p->ch = ch;
    p->next = nullptr;           // 创建结点要记得初始化 next

    if (head == nullptr) {
        head = p;
        tail = p;
    } else {
        tail->next = p;
        tail = p;
    }
}

node* list(string s) {
    node* head = nullptr;
    node* tail = nullptr;

    for (int i = 0; i < s.size(); i++) {
        append(head, tail, s[i]);
    }

    return head;
}

void clear(node* head) {
    while (head != nullptr) {
        node* temp = head;
        head = head->next;
        delete temp;
    }
}

int main() {
    string s;

    while (getline(cin, s)) {      // cin >> s 无法读取完整一行，遇到空格会停止
        node* a = list(s);
        int counta = 0;
        int counte = 0;
        int counti = 0;
        int counto = 0;
        int countu = 0;

        for (node* p = a; p != nullptr; p = p->next) {
            char c = p->ch;
            if (c == 'A' || c == 'a') {
                counta++;
            } else if (c == 'E' || c == 'e') {
                counte++;
            } else if (c == 'I' || c == 'i') {
                counti++;
            } else if (c == 'O' || c == 'o') {
                counto++;
            } else if (c == 'U' || c == 'u') {
                countu++;
            }
        }

        cout << "A: " << counta << endl;
        cout << "E: " << counte << endl;
        cout << "I: " << counti << endl;
        cout << "O: " << counto << endl;
        cout << "U: " << countu << endl;

        clear(a);
    }
}

/*
主函数简化：
int main() {
    string s;

    while (getline(cin, s)) {
        node* a = list(s);

        int count[5] = {0};
        string vowels = "AEIOU";

        for (node* p = a; p != nullptr; p = p->next) {
            char c = p->ch;

            for (int i = 0; i < 5; i++) {
                if (c == vowels[i] || c == vowels[i] + ('a' - 'A')) {
                    count[i]++;
                    break;
                }
            }
        }

        for (int i = 0; i < 5; i++) {
            cout << vowels[i] << ": " << count[i] << endl;
        }

        clear(a);
    }
}
*/
```

**解析**

整行文本可能包含空格、标点甚至空行，所以输入必须用 `getline(cin, s)` 而不是遇空格就截断的 `cin >> s`。程序先借尾插函数 `append` 把每个字符依次挂进单向链表，再顺序扫一遍链表，对五种元音分别匹配大小写并计数，最后按 `A` 到 `U` 的固定顺序输出五行并释放链表。

注释里的简化版把五个计数器合成 `count[5]`，配合字符串 `"AEIOU"` 与大小写 ASCII 偏移量 `'a' - 'A'` 消除了重复分支，逻辑完全等价。

> **易错点**：新结点必须把 `p->next` 设为 `nullptr`，否则链表末尾会变成野指针；读入必须用 `getline` 保留整行空格，换成 `cin >> s` 会在第一个空格处截断。遇到长度为 0 的空行时，`list(s)` 返回空指针，遍历和释放都会安全跳过，仍需正常打印五个 `0`；输出里使用英文半角冒号加一个空格，计数为 0 的元音也不可省略。

## E

<!-- homework-topic: 职工链表增删与退休 -->

> **题目**　**职工链表增删与退休**
>
> 建立包含编号、年龄、性别的职工单向链表，分别编写函数实现遍历输出、统计男女职工人数、尾部插入、按编号删除，以及退休处理。退休条件统一为男性年龄≥60岁或女性年龄≥55岁。将退休结点从在职链表移入另一条链表，并保持原先后顺序。
>
> **输入**
>
> 第一行为初始人数n（0≤n≤100），随后n行，每行输入编号、年龄、性别M或F。编号为正整数且不重复，年龄为0～120。之后每行一条命令：output；count_gender；insert id age gender；delete id；retire；end。新插入的编号不与已有职工重复。delete未找到编号时不操作；end结束程序。
>
> **输出**
>
> 按当前链表顺序逐行输出"编号 年龄 性别"；count_gender输出“男性人数 女性人数”；retire只输出本次新退休职工。空链表的output或无新退休职工的retire不输出任何行。insert、delete、end不输出。命令结果之间不加空行。
>
> **样例输入**
>
> ```text
> 3
> 101 45 M
> 102 50 F
> 103 62 M
> output
> count_gender
> insert 104 55 M
> delete 102
> retire
> end
> ```
>
> **样例输出**
>
> ```text
> 101 45 M
> 102 50 F
> 103 62 M
> 2 1
> 103 62 M
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

struct node {
    int id;
    int age;
    char gender;
    node* next;
};

void append(node*& head, node*& tail, int id, int age, char gender) {
    node* p = new node;
    p->id = id;
    p->age = age;
    p->gender = gender;
    p->next = nullptr;

    if (head == nullptr) {
        head = p;
        tail = p;
    } else {
        tail->next = p;
        tail = p;
    }
}

node* remove(node*& head, node*& tail, int id) {   // 让 remove() 只负责摘下结点、不释放结点，并返回被摘下的结点地址
    node* previous = nullptr;

    for (node* p = head; p != nullptr; previous = p, p = p->next) {    // for 第三部分可用逗号分隔多个表达式，从左到右执行
        if (p->id == id) {
            if (previous == nullptr) {
                head = p->next;
            } else {
                previous->next = p->next;
            }

            if (p == tail) {
                tail = previous;
            }

            p->next = nullptr;
            return p;
        }
    }

    return nullptr;
}

void output(node* head) {
    for (node* p = head; p != nullptr; p = p->next) {
        cout << p->id << " " << p->age << " " << p->gender << endl;
    }
}

void count(node* head) {
    int countM = 0;
    int countF = 0;

    for (node* p = head; p != nullptr; p = p->next) {
        if (p->gender == 'M') {
            countM++;
        } else if (p->gender == 'F') {
            countF++;
        }
    }

    cout << countM << " " << countF << endl;
}

void retire(node*& head, node*& tail, node*& retirehead, node*& retiretail) {
    for (node* p = head, *next = nullptr; p != nullptr; p = next) {    // 同句定义两个指针时，每个变量前都需要 *
        next = p->next;                                                // 模板：遍历过程中可能删除或转移当前结点，先存 next

        if ((p->gender == 'M' && p->age >= 60) || (p->gender == 'F' && p->age >= 55)) {
            node* temp = remove(head, tail, p->id);

            if (retirehead == nullptr) {
                retirehead = temp;
                retiretail = temp;
            } else {
                retiretail->next = temp;
                retiretail = temp;
            }

            cout << temp->id << " " << temp->age << " " << temp->gender << endl;
        }
    }
}

void clear(node* head) {
    while (head != nullptr) {
        node* p = head;
        head = head->next;
        delete p;
    }
}

int main() {
    int n;

    while (cin >> n) {
        node* head = nullptr;
        node* tail = nullptr;
        node* retirehead = nullptr;
        node* retiretail = nullptr;

        for (int i = 0; i < n; i++) {
            int id;
            int age;
            char gender;
            cin >> id >> age >> gender;

            append(head, tail, id, age, gender);
        }

        string cmd;
        while (cin >> cmd) {
            if (cmd == "output") {
                output(head);
            } else if (cmd == "count_gender") {
                count(head);
            } else if (cmd == "delete") {
                int id;
                cin >> id;
                delete remove(head, tail, id);
            } else if (cmd == "insert") {
                int id, age;
                char gender;
                cin >> id >> age >> gender;
                append(head, tail, id, age, gender);
            } else if (cmd == "retire") {
                retire(head, tail, retirehead, retiretail);
            } else if (cmd == "end") {
                break;
            }
        }

        clear(head);
        clear(retirehead);
    }

    return 0;
}
```

**解析**

程序最漂亮的设计是**把「摘链」和「销毁」解耦**：`remove` 只负责把目标结点从在职链表摘下、把 `p->next` 置空并返回结点地址，而不直接 `delete`。因此 `delete` 命令顺手 `delete remove(...)` 就能销毁（未找到时 `delete nullptr` 安全无害），而 `retire` 命令直接把返回的原结点尾插进退休链表，既零拷贝又复用逻辑。

![职工链表退休转移：先暂存 next，再摘链尾插退休链表](/images/cpp-oj11/oj15-e-employee-retire-list.webp)

六条命令在主循环里的职责划分清晰明了：

| 命令 | 调用函数 | 链表变化与输出 |
| --- | --- | --- |
| `output` | `output(head)` | 顺序打印在职链表；空链不输出 |
| `count_gender` | `count(head)` | 统计 `M`、`F` 人数并输出一行 |
| `insert id age gender` | `append(...)` | 尾插新结点到在职链表，无输出 |
| `delete id` | `delete remove(...)` | 摘下并释放匹配结点；未找到时不操作 |
| `retire` | `retire(...)` | 移出达龄职工到退休链尾，仅输出本次新退休者 |
| `end` | `break` | 结束本组命令并分别释放两条链表 |

`retire` 的关键在于「边遍历、边把当前结点搬走」：必须在调用 `remove` 之前就先把 `p->next` 存进 `next`，因为摘链会把 `p->next` 清空；下一轮靠 `p = next` 才能平稳滑到后继结点。

> **易错点**：在 `remove` 中摘掉尾结点时必须同步把 `tail` 退回 `previous`（若原链仅剩一结点，`head` 与 `tail` 同时归空），否则下一次 `insert` 会把新结点挂到已删除或已搬走的结点后面；`retire` 遍历前必须先执行 `next = p->next`，因为 `remove` 会把 `p->next` 置空，否则循环无法继续；同句声明两个指针要写 `node* p = head, *next = nullptr`，漏掉第二个 `*` 会编译失败。`delete` 命令里的 `delete remove(...)` 在未找到时对 `nullptr` 调用 `delete`，标准保证这是安全的。

> **理解关键**：`remove` 只摘下结点并返回地址、不负责释放，同一份摘链代码才能同时服务两个命令：`delete` 顺手销毁返回值，`retire` 把返回值尾插进退休链表，既保持原先顺序又不用复制数据。题目规模 $n \le 100$ 且编号唯一，按 `p->id` 重新查找总能精确摘下当前结点；若规模扩大，可在遍历时同步维护前驱指针就地摘链，将单次 `retire` 从 $O(n^2)$ 降到 $O(n)$。

## F

<!-- homework-topic: 四边形形状判定 -->

> **题目**　**四边形形状判定**
>
> 用结构体表示平面上的点，按边界顺序输入四个顶点，判断图形是正方形、非正方形的矩形，还是其他四边形。要求定义以点结构体为参数的两点距离函数。
>
> **输入**
>
> 每组输入8个实数，依次为4个顶点的x、y坐标。保证四点按顺时针或逆时针排列，组成非退化、无自交的四边形。坐标绝对值不超过1000。
>
> **输出**
>
> 每组输出一行：正方形输出Square；矩形但非正方形输出Rectangle；其他情况输出Other Quadrilateral。
>
> **样例输入**
>
> ```text
> 0.0 0.0 1.0 1.0 0.0 2.0 -1.0 1.0
> ```
>
> **样例输出**
>
> ```text
> Square
> ```

**解答**

```cpp
#include <iostream>
#include <cmath>
using namespace std;

struct point {
    double x;
    double y;
};

double distance(point p1, point p2) {
    double dx = p1.x - p2.x;
    double dy = p1.y - p2.y;

    return sqrt(dx * dx + dy * dy);
}

bool equal(double a, double b) {
    return fabs(a - b) < 1e-8;
}

int main() {
    point A, B, C, D;

    while (cin >> A.x >> A.y >> B.x >> B.y >> C.x >> C.y >> D.x >> D.y) {
        double a = distance(A, B);
        double b = distance(C, B);
        double c = distance(C, D);
        double d = distance(D, A);

        double e = distance(A, C);
        double f = distance(B, D);

        if (equal(a, c) && equal(b, d) && equal(e, f)) {
            if (equal(a, b)) {
                cout << "Square" << endl;
            } else {
                cout << "Rectangle" << endl;
            }
        } else {
            cout << "Other Quadrilateral" << endl;
        }
    }

    return 0;
}
```

**解析**

如果用斜率去判垂直，既要特判垂直于坐标轴的竖直线，又怕斜放图形带来麻烦；改用「四条边长 + 两条对角线长度」就完全与旋转角度无关，还自然契合题目的距离函数要求。

![四边形形状判定：边长与对角线的旋转不变判断](/images/cpp-oj11/oj15-f-quad-geometry.webp)

因为题目保证四点按边界顺序给出且非退化、无自交，四条边必然依次是 `AB`、`BC`、`CD`、`DA`，对角线必然是 `AC`、`BD`。两组对边分别相等锁定平行四边形，再加上两条对角线相等就锁定矩形，最后再看一对邻边是否相等即可区分 `Square` 与 `Rectangle`。缺了「对角线相等」会把一般平行四边形或菱形错判进来。

距离计算经过 `sqrt` 开方会产生极小的浮点舍入误差（如斜放正方形的边长 $\sqrt{2}$），因此封装了带 $10^{-8}$ 容差的 `equal` 函数。

> **易错点**：判定相等绝不能直接用 `==` 比较两个 `double`；四条边的配对也必须按输入的边界顺序取 `AB` 与 `CD`、`BC` 与 `DA`，写成交叉的两组会把一般四边形误判成平行四边形。只检查两组对边相等就输出矩形，会漏掉菱形等「对边相等但邻边不等且对角线不等」的反例，必须再要求两条对角线 `AC`、`BD` 相等；输出字符串严格区分大小写，`Other Quadrilateral` 中间恰好一个空格。

> **理解关键**：题目保证四点按顺时针或逆时针给出且无自交，因此不需要用向量叉积或斜率去判平行、垂直，只比较六段距离即可。对边分别相等推出平行四边形，平行四边形加对角线相等推出矩形，矩形再加一条邻边相等推出正方形——三层条件依次收紧，整套判断与图形摆放角度无关。

## G

<!-- homework-topic: 并列最高分 -->

> **题目**　**并列最高分**
>
> 将学生姓名和成绩存入结构体数组，寻找最高成绩，并按输入顺序输出所有并列最高分的学生。
>
> **输入**
>
> 每组先输入学生人数n（1≤n≤100），随后n行，每行一个不含空格、长度不超过50的姓名及成绩。成绩范围为0～100。
>
> **输出**
>
> 每位最高分学生占一行，输出姓名和保留两位小数的成绩，以一个空格分隔。不同数据组之间不加空行。
>
> **样例输入**
>
> ```text
> 4
> David 88.0
> Eva 92.5
> Frank 85.5
> Grace 92.5
> ```
>
> **样例输出**
>
> ```text
> Eva 92.50
> Grace 92.50
> ```

**解答**

```cpp
#include <iostream>
#include <string>
#include <iomanip>
using namespace std;

struct student {
    string name;
    double score;
};

int main() {
    int n;

    while (cin >> n) {
        student a[100];
        double max = 0;       // 将 max 初始化为一个比所有成绩都小的值

        for (int i = 0; i < n; i++) {
            cin >> a[i].name >> a[i].score;

            if (a[i].score > max) {
                max = a[i].score;
            }
        }

        for (int i = 0; i < n; i++) {
            if (a[i].score == max) {
                cout << a[i].name << " " << fixed << setprecision(2) << a[i].score << endl;
            }
        }
    }

    return 0;
}
```

**解析**

要按原输入顺序输出**所有**并列最高分，既不能边读边输出（读完前不知道最高分是多少），也没必要排序（不稳定排序还可能打乱并列者的先后）。最干净的方案就是两遍线性扫描：第一遍把全部记录存进结构体数组并求出最高分 `max`，第二遍按原下标顺序把所有 `a[i].score == max` 的学生打出来，时间复杂度 $O(n)$。

这里之所以可以直接对 `double` 用 `==` 比较，是因为 `max` 来自某条原始成绩的直接赋值，中间没有任何算术运算引入舍入误差，输入中数值相同的分数（如 `92.5` 与 `92.50`）在内存里的二进制表示完全一致。

因为题目保证成绩在 $0 \sim 100$ 之间，把 `max` 初始化为 `0` 即使全员 $0$ 分也能全部输出。

> **易错点**：写通用代码时更习惯在读入第一名学生后令 `max = a[0].score`，避免遇上负分数据失效；输出必须同时配合 `fixed` 与 `setprecision(2)`，单写后者控制的是总有效数字位数而非小数位数；判定并列时用 `==` 在本题成立，是因为 `max` 直接取自输入值、未参与算术运算，若成绩经过加权或缩放计算，就应改成带容差的比较。

## H

<!-- homework-topic: 复数四则运算 -->

> **题目**　**复数四则运算**
>
> 用结构体表示复数，输入两个复数和运算符，计算第一个复数与第二个复数的加、减、乘或除运算。
>
> **输入**
>
> 每组先输入运算符+、-、*或/，再输入两行，每行两个实数，依次表示一个复数的实部和虚部。各分量绝对值不超过1000。除法的第二个复数保证不为0。
>
> **输出**
>
> 每组输出一行，依次为结果的实部和虚部，以一个空格分隔，均保留两位小数。数学上的零输出为0.00。
>
> **样例输入**
>
> ```text
> +
> 1.0 2.0
> 3.0 4.0
> ```
>
> **样例输出**
>
> ```text
> 4.00 6.00
> ```

**解答**

```cpp
#include <iostream>
#include <iomanip>
using namespace std;

struct complex {
    double real;
    double imaginary;
};

void output(complex b) {
    cout << fixed << setprecision(2) << b.real << " " << fixed << setprecision(2) << b.imaginary << endl;
}

int main() {
    char ch;

    while (cin >> ch) {
        complex a[2];

        for (int i = 0; i < 2; i++) {
            cin >> a[i].real >> a[i].imaginary;
        }

        complex b;

        if (ch == '+') {
            b.real = a[0].real + a[1].real;
            b.imaginary = a[0].imaginary + a[1].imaginary;
            output(b);
        } else if (ch == '-') {
            b.real = a[0].real - a[1].real;
            b.imaginary = a[0].imaginary - a[1].imaginary;
            output(b);
        } else if (ch == '*') {
            b.real = a[0].real * a[1].real - a[0].imaginary * a[1].imaginary;
            b.imaginary = a[0].real * a[1].imaginary + a[1].real * a[0].imaginary;
            output(b);
        } else if (ch == '/') {
            b.real = (a[0].real * a[1].real + a[0].imaginary * a[1].imaginary) /
                     (a[1].real * a[1].real + a[1].imaginary * a[1].imaginary);
            b.imaginary = (a[0].imaginary * a[1].real - a[0].real * a[1].imaginary) /
                          (a[1].real * a[1].real + a[1].imaginary * a[1].imaginary);
            output(b);
        }
    }

    return 0;
}

/*
调用复数标准库：
#include <iostream>
#include <iomanip>
#include <complex>
using namespace std;

int main() {
    char ch;
    cout << fixed << setprecision(2);

    while (cin >> ch) {
        double r1, i1, r2, i2;
        cin >> r1 >> i1 >> r2 >> i2;

        complex<double> a(r1, i1), b(r2, i2), c;

        switch (ch) {
            case '+': c = a + b; break;
            case '-': c = a - b; break;
            case '*': c = a * b; break;
            case '/': c = a / b; break;
        }

        cout << c.real() << " " << c.imag() << endl;
    }

    return 0;
}

使用 switch 语句：
#include <iostream>
#include <iomanip>
using namespace std;

struct C {
    double r, i;
};

C calc(char op, C a, C b) {
    switch (op) {
        case '+':
            return {a.r + b.r, a.i + b.i};
        case '-':
            return {a.r - b.r, a.i - b.i};
        case '*':
            return {a.r * b.r - a.i * b.i, a.r * b.i + b.r * a.i};
        case '/': {
            double d = b.r * b.r + b.i * b.i;
            return {(a.r * b.r + a.i * b.i) / d,
                    (a.i * b.r - a.r * b.i) / d};
        }
    }
    return {};
}

int main() {
    char ch;
    cout << fixed << setprecision(2);

    while (cin >> ch) {
        C a, b;
        cin >> a.r >> a.i >> b.r >> b.i;

        C c = calc(ch, a, b);
        cout << c.r << " " << c.i << endl;
    }

    return 0;
}
*/
```

**解析**

用结构体把实部与虚部打包后，按运算符分四条分支套用复数运算法则即可。设两个复数为 $z_1 = a + bi$ 与 $z_2 = c + di$，除法通过同乘分母共轭 $c - di$ 化实（题目保证除数非零，故 $c^2 + d^2 > 0$）：

| 运算 | 实部 | 虚部 |
| --- | --- | --- |
| $z_1 + z_2$ | $a + c$ | $b + d$ |
| $z_1 - z_2$ | $a - c$ | $b - d$ |
| $z_1 \times z_2$ | $ac - bd$ | $ad + bc$ |
| $\dfrac{z_1}{z_2}$ | $\dfrac{ac + bd}{c^2 + d^2}$ | $\dfrac{bc - ad}{c^2 + d^2}$ |

分母有理化来自乘以共轭复数：$(a + bi)(c - di) = (ac + bd) + (bc - ad)i$，实部虚部同除以 $c^2 + d^2$ 即得除法公式。乘除法最容易把符号写反：乘法实部因为 $i^2 = -1$ 是减号；除法虚部分子是 $bc - ad$ 而非 $ad - bc$。注释还补充了直接用 `<complex>` 以及 `switch` 提前缓存公共分母 `d` 的精简写法。

> **易错点**：题目特别要求「数学上的零输出为 `0.00`」。浮点算术得到 `-0.0` 或四舍五入后落成 `-0.00` 的极小负数（如 `-0.001`）时，原代码会直接打印 `-0.00`，稳妥做法是在输出前把 `fabs(x) < 5e-3` 的分量归为 `0.0`。此外自定义结构体若命名为 `complex`，不要同时引入 `<complex>` 并写 `using namespace std;`，以免与 `std::complex` 命名冲突。

## I

<!-- homework-topic: 左移一位 -->

> **题目**　**左移一位**
>
> 编写函数，用位运算求整数左移一位所对应的数值，即原数乘以2。结果保证在32位有符号整数范围内。
>
> **输入**
>
> 每行一个整数num，-1073741824≤num≤1073741823。输入可含多组数据
>
> **输出**
>
> 每组输出一行，为num乘以2后的十进制整数
>
> **样例输入**
>
> ```text
> 5
> ```
>
> **样例输出**
>
> ```text
> 10
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int move(int num) {
    int n = num << 1;
    return n;
}

int main() {
    int num;

    while (cin >> num) {
        cout << move(num) << endl;
    }

    return 0;
}

/*
旧版 C++ 标准并没有为负数左移规定这种行为。兼容写法：
#include <iostream>
using namespace std;

int move(int num) {
    if (num >= 0) {
        return num << 1;
    } else {
        return -((-(num + 1)) << 1) - 2;
    }
}

int main() {
    int num;

    while (cin >> num) {
        cout << move(num) << endl;
    }

    return 0;
}
*/
```

**解析**

在二进制补码中，所有位整体左移 1 位、最低位补 $0$，等价于每一位的权值翻倍，即乘以 $2$。输入范围 $[-2^{30}, 2^{30} - 1]$ 恰好保证结果落在 32 位有符号 `int` 区间 $[-2^{31}, 2^{31} - 1]$ 内不会溢出。

从 C++20 起标准才明确规定有符号左移按补码位模式进行；在 C++17 及更早标准下，对负数执行 `<<` 属于未定义行为（见 [C++17 移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) 与 [C++20 移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift)）。注释里的兼容写法先把负数映射成非负整数 `-(num + 1)` 安全左移再还原：

$$-\bigl((-(num + 1)) \ll 1\bigr) - 2 = 2(num + 1) - 2 = 2 \cdot num$$

即便在最小边界 `-1073741824` 处，中间量 `1073741823 << 1 = 2147483646` 再取负减 $2$ 恰好得 `-2147483648`，全程不溢出。

> **易错点**：在 `using namespace std;` 下如果间接引入 `<utility>`，自定义函数名 `move` 可能与 `std::move` 冲突；若在 `cout` 里直接输出移位表达式，务必加括号写成 `cout << (num << 1)`，因为移位优先级低于加减且与流插入同级；题目输入的上下界正是为了保证 `num << 1` 不溢出，不能把范围进一步放大。

> **理解关键**：有符号整数在补码下左移一位时，除符号位外各位权值翻倍、符号位也随进位变化，结果恰好等于乘以 $2$；只有输入落在 $[-2^{30}, 2^{30} - 1]$ 才能保证移出的位不会改变符号含义。负数左移在 C++20 前属于未定义行为，兼容写法先借 `-(num + 1)` 把负数变成非负整数再左移，最后减回偏移，既避开未定义行为又覆盖 `-1073741824` 的边界。

## J

<!-- homework-topic: 算术右移与补码 -->

> **题目**　**算术右移与补码**
>
> 将一个32位有符号整数算术右移4位，分别输出移位前后的32位二进制补码。右移时，非负数高位补0，负数高位补1。
>
> **输入**
>
> 每行一个整数num，-2147483648≤num≤2147483647。输入可含多组数据
>
> **输出**
>
> 每组输出两行。第一行以"before shift:"开头，冒号后1个空格；第二行以"after shift:"开头，冒号后2个空格。其后均为32个二进制位。各组之间无空行。
>
> **样例输入**
>
> ```text
> 16
> -16
> ```
>
> **样例输出**
>
> ```text
> before shift: 00000000000000000000000000010000
> after shift:  00000000000000000000000000000001
> before shift: 11111111111111111111111111110000
> after shift:  11111111111111111111111111111111
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

void print(int n) {
    for (int i = 31; i >= 0; i--) {
        cout << ((n >> i) & 1);
    }
    cout << endl;
}

int main() {
    int n;

    while (cin >> n) {
        cout << "before shift:  ";
        print(n);

        n >>= 4;
        cout << "after shift:  ";
        print(n);
    }
}

/*
兼容旧版本主函数：
将有符号整数转换成无符号整数，在 32 位环境下可以得到原整数对应的 32 位补码位模式；
无符号整数的右移规则在新旧 C++ 标准中都是明确的：高位补 0，低位丢弃。
所以我们只需要在原数为负数时，手动将最高 4 位变成 1。
手动补 1：
0xF0000000 是一个十六进制数，对应的 32 位二进制为：
1111 0000 0000 0000 0000 0000 0000 0000

int main() {
    int num;

    while (cin >> num) {
        unsigned int n = num;

        cout << "before shift: ";
        print(n);

        n = n >> 4;

        if (num < 0) {
            n = n | 0xF0000000;
        }

        cout << "after shift:  ";
        print(n);
    }
}
*/
```

**解析**

程序先打印移位前的 32 位补码，再原地执行 `n >>= 4` 完成算术右移并再打印一次。`print` 函数从最高位 `31` 倒序扫到最低位 `0`，用 `((n >> i) & 1)` 把第 `i` 位移到最低位再屏蔽其余 31 位，逐位输出 `0` 或 `1`（若从 $0$ 扫到 $31$ 会把二进制串左右颠倒）。

![32 位补码算术右移 4 位与符号位扩展](/images/cpp-oj11/oj15-j-arith-right-shift.webp)

> **易错点**：
> - **输出空格数**：主程序第 1 行写成了 `"before shift:  "`（冒号后两个空格），而题面规定 `before shift:` 后为 1 个空格、`after shift:` 后为 2 个空格；注释版写对了 1 个空格，严格判空时务必核对。
> - **括号与优先级**：表达式 `((n >> i) & 1)` 最外层的括号不可省，因为 `<<` 优先级高于 `&`，漏括会变成先输出再按位与而编译失败。
> - **标准与兼容写法**：C++20 起才将有符号右移统一规定为算术右移，更早标准属于实现定义（见 [C++17 移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) 与 [C++20 移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift)）；若采用注释里的 `unsigned int` 兼容方案，`print` 形参也必须同步改成 `unsigned int`（掩码宜写 `0xF0000000u`），否则函数内会重新落回有符号右移。

> **理解关键**：`print` 从第 31 位向第 0 位扫描，才能把最高位最先打印；所有整数只有 32 位，任何一遍循环的移位量都在 `0..31` 内，因此 `n >> i` 是合法移位。算术右移 4 位对正数是高位补 0，对负数是高位补 1，所以 `-16` 的 `1111...0000` 会变成全 1 的 `-1`，而不是逻辑右移得到的 `0x0FFFFFFF`。

## 总结

- **先看方向再选结构**（A、B）：多项式乘法利用指数有界改用桶数组，大整数加法用两次头插法统一「低位先算」与「高位先输出」；选结构前先确认范围与遍历方向。
- **摘链与销毁解耦，遍历前先存后继**（C、E）：归并时判空优先、游标同步后移，同编号求和为 0 直接不插入；`remove` 只摘链返回结点，`delete` 与 `retire` 各自决定销毁还是转移，移走当前结点前必须先保存 `next` 并维护 `tail`。
- **结构体做载体、边界写进条件**（F、G、H）：几何判定用距离和容差避开斜率与浮点误差，并列最高分用两遍扫描保留输入顺序，复数运算注意乘除法符号与 `-0.00`。
- **移位前先看类型和位宽**（I、J）：对无符号整数左移一位，最低位补零，最高位移出。移位量必须非负且小于整型提升后的位宽。处理符号位时，要先分清题目要求补零还是保留符号。

---
slug: "15-oj-homework-06"
title: "第六次作业（单链表、结构体与位运算）"
summary: "多项式乘积、大数相加、链表归并、元音统计、职工退休、四边形判定、最高分、复数运算与移位补码。"
updatedAt: "2026-12-17"
content_type: "reference"
group: "homework"
displayNumber: "10"
sources:
  - kind: article
    title: "本组作业原件（Google Drive）"
    url: "https://drive.google.com/drive/folders/10lcQUC0l4xxyYtA_IcXXiK1pKqgrEvbd"
---

**来源**　课后作业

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
#include<iostream>
using namespace std;

struct node {
    long long coefficient;
    int exponent;
    node* next;
};

void append(node*& head,node*& tail,long long c,int e) {
    node* p=new node;
    p->coefficient=c;
    p->exponent=e;
    p->next=nullptr;

    if(head==nullptr) {
        head=p;
        tail=p;
    } else {
        tail->next=p;
        tail=p;
    }
}

node* list(int n) {
    node* head=nullptr;
    node* tail=nullptr;

    for(int i=0;i<n;i++) {
        long long c;
        int e;
        cin>>c>>e;
        append(head,tail,c,e);
    }
    return head;
}

node* multiply(node* a,node* b) {
    long long sum[2001]={0};

    for(node* p=a;p !=nullptr;p=p->next) {
        for(node* q=b;q!=nullptr;q=q->next) {
            int e=p->exponent+q->exponent;
            sum[e]+=p->coefficient*q->coefficient;
        }
    }

    node* head=nullptr;
    node* tail=nullptr;

    for(int i=2000;i>=0;i--) {
        if(sum[i]!=0) {
            append(head,tail,sum[i],i);
        }
    }

    return head;
}

void destroy(node* head) {
    while(head!=nullptr) {
        node* p=head;
        head=head->next;
        delete p;
    }
}

int main() {
    int n,m;

    while(cin>>n>>m) {
        node* a=list(n);
        node* b=list(m);
        node* c=multiply(a,b);

        int count=0;

        for(node* p=c;p!=nullptr;p=p->next) {    //遍历链表
            count++;
        }
        cout<<count<<endl;

        for(node* p=c;p!=nullptr;p=p->next) {
            cout<<p->coefficient<<" "<<p->exponent<<endl;
        }

        destroy(a);
        destroy(b);
        destroy(c);
    }
    return 0;
}
```

**解析**

如果一边交叉相乘、一边往结果链表里有序插入并合并同类项，每次都要查位置、改指针，抵消为 $0$ 时还要额外删结点，很容易出错。题目给出 $0 \le \text{指数} \le 1000$，因此任意两项相乘后的指数之和必然落在 $0 \sim 2000$ 之间。

代码抓住这个范围限制，用数组 `sum[2001]` 做「指数桶」，把同类项合并、零项过滤和降序排列三件事一次解决。

整个计算分为建链、入桶、倒序重建和释放四步。以 $(2x + 1)(3x^2 - 1)$ 为例，乘积项按指数写入 `sum[e]` 后，再从 `2000` 扫到 `0`：

| 相乘项 | 指数和 `e` | 累加到 `sum[e]` | 倒序扫描 `2000 → 0` |
| --- | --- | --- | --- |
| $2x \cdot 3x^2$ | `3` | `sum[3] += 6` | 输出首结点 `(6, 3)` |
| $1 \cdot 3x^2$ | `2` | `sum[2] += 3` | 尾插 `(3, 2)` |
| $2x \cdot (-1)$ | `1` | `sum[1] += -2` | 尾插 `(-2, 1)` |
| $1 \cdot (-1)$ | `0` | `sum[0] += -1` | 尾插 `(-1, 0)` |

扫描时只对 `sum[i] != 0` 的下标调用 `append`，既自动跳过系数正负抵消的项（例如 $(x+1)(x-1)$ 中 `sum[1]` 累加为 `0`），又天然保证结果链表按指数递减。

随后遍历结果链表一次统计项数 `count`，再输出各项，最后分别 `destroy` 释放 `a`、`b`、`c` 三条链表。时间复杂度为 $O(nm + 2000)$，在 $n, m \le 100$ 的规模下非常充裕。

**易错点**

- **数组大小与清零**：指数之和最大为 `1000 + 1000 = 2000`，数组必须开 `sum[2001]`（覆盖下标 `0..2000`）并写 `={0}` 初始化；写成 `sum[2000]` 会在最高次项越界，漏清零会带入栈上随机值。
- **尾插必须传指针引用**：`append(node*& head, node*& tail, ...)` 中的 `&` 不能省，否则空链表插入第一个结点时只改了形参副本，调用方的 `head` 始终为 `nullptr`。
- **零多项式输出**：当 `n == 0`、`m == 0` 或全部项抵消时，结果链表 `c` 为空，`count` 为 `0`，只输出一行 `0`、不输出多余空行，正好满足题意。
- **系数类型与释放顺序**：系数用 `long long` 防止乘积累加溢出；每组结束要释放全部三条链表，且 `destroy` 必须先保存当前结点、再移动 `head = head->next`，最后 `delete p`，避免释放后再解引用。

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
#include<iostream>
using namespace std;
#include<string>

struct node {
    int data;
    node* next;
};

node* list(string s) {
    node* head=nullptr;

    for(int i=0;i<s.size();i++) {
        node* p=new node;
        p->data=s[i]-'0';     //将字符转化为整数
        p->next=head;
        head=p;
    }

    return head;
}

node* add(node* a,node* b) {
    node* head=nullptr;
    int carry=0;           //进位，定义在while外部，因为每轮循环要用上轮循环算出的carry

    while(a!=nullptr||b!=nullptr||carry!=0) {
        int sum=carry;

        if(a!=nullptr) {
            sum+=a->data;
            a=a->next;
        }

        if(b!=nullptr) {
            sum+=b->data;
            b=b->next;
        }

        node* p=new node;
        carry=sum/10;
        p->data=sum%10;

        p->next=head;
        head=p;
    }

    return head;
}

void destroy(node* head) {
    while(head!=nullptr) {
        node* p=head;
        head=head->next;
        delete p;
    }
}

int main() {
    string s1,s2;
    while(cin>>s1>>s2) {
        node* a;
        node* b;
        a=list(s1);
        b=list(s2);

        node* c=add(a,b);

        for(node* p=c;p!=nullptr;p=p->next) {
            cout<<p->data;
        }
        cout<<endl;

        destroy(a);
        destroy(b);
        destroy(c);
    }

    return 0;
}
```

**解析**

大整数最长可达 500 位，远超 64 位整数上限，因此只能按位存入链表模拟竖式加法。竖式计算需要「从低位到高位」，而最终输出要求「从高位到低位」；代码巧妙地利用**两次头插法**完成两次翻转，省去了反转链表或借助栈的额外代码：

```text
输入 "123" ──从左到右头插──▶ 3 → 2 → 1   (表头是个位，方便向高位推进)
输入  "89" ──从左到右头插──▶ 9 → 8       (表头是个位)
                              ↓ 逐位相加，每算出一位再次头插
结果链表   ◀──────────────── 2 → 1 → 2   (表头回到最高位，正序输出即可)
```

以 `999 + 1` 为例，可以清楚看到循环如何处理长度不等与最高位进位：

| 轮次 | `a` 当前位 | `b` 当前位 | 入轮 `carry` | `sum` | 写入结果位（头插） | 出轮 `carry` | 结果链表 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `9` | `1` | `0` | `10` | `0` | `1` | `0` |
| 2 | `9` | 空 | `1` | `10` | `0` | `1` | `0 → 0` |
| 3 | `9` | 空 | `1` | `10` | `0` | `1` | `0 → 0 → 0` |
| 4 | 空 | 空 | `1` | `1` | `1` | `0` | `1 → 0 → 0 → 0` |

两数位数分别记为 $n$、$m$，建链、相加与输出均为一次线性遍历，总时间与空间复杂度都是 $O(n + m)$。

**易错点**

- **`carry` 必须定义在 `while` 循环外**：进位需要跨轮传递，如果写进 `while` 内部，每轮都会重置为 `0`，进位全部丢失。
- **循环条件不能漏 `carry != 0`**：如上表第 4 轮所示，两条链表都走完后仍可能残留一个 `carry == 1`；只写 `a != nullptr || b != nullptr` 会把 `999 + 1` 错算成 `000`。
- **字符转数字减 `'0'`**：`s[i] - '0'` 将 `'0'..'9'` 转为数值 `0..9`；直接赋 `s[i]` 会存进 ASCII 码（`48..57`）。
- **先求进位、取余都基于同一个 `sum`**：`carry = sum / 10` 与 `p->data = sum % 10` 都读取原 `sum`，切勿先改写 `sum %= 10` 再除 `10`。
- **前导零前提**：本题保证输入无前导零（整数 `0` 除外），因此按上述流程不会产生多余前导零；若改用于允许前导零输入的场景，输出前需跳过多余的 `0` 并至少保留最后一位。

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
#include<iostream>
using namespace std;

struct node {
    int id;
    int num;
    node* next;
};

void append(node*& head,node*& tail,int id,int num) {
    node* p=new node;
    p->id=id;
    p->num=num;
    p->next=nullptr;

    if(head==nullptr) {          //写两个==
        head=p;
        tail=p;
    } else {
        tail->next=p;
        tail=p;
    }
}

node* list(int n) {
    node* head=nullptr;
    node* tail=nullptr;

    for(int i=0;i<n;i++) {
        int id,num;
        cin>>id>>num;
        append(head,tail,id,num);
    }

    return head;
}

void clear(node* head) {
    while(head!=nullptr) {
        node* temp=head;
        head=head->next;
        delete temp;
    }
}

int main() {
    int n,m;
    while(cin>>n>>m) {
        node* headA=list(n);
        node* headB=list(m);

        node* a=headA;
        node* b=headB;

        node* head=nullptr;
        node* tail=nullptr;
        int count=0;

        while(a!=nullptr||b!=nullptr) {         //双指针法
            if(a==nullptr) {
                append(head,tail,b->id,b->num);     //考虑了其中一个指针一开始就为空的情况,否则访问不到“空指针->id”,报错
                b=b->next;
                count++;
            } else if(b==nullptr) {
                append(head,tail,a->id,a->num);
                a=a->next;
                count++;
            }else if(a->id>b->id) {
                append(head,tail,b->id,b->num);
                b=b->next;
                count++;
            } else if(a->id<b->id) {
                append(head,tail,a->id,a->num);
                a=a->next;
                count++;
            } else {
                int sum=a->num+b->num;

                if(sum!=0) {
                    append(head,tail,a->id,sum);
                    count++;                       //a和b指向next不能放进这个小if，因为无论sum是否未0，a,b都要往后走
                }                                 //不需要写sum=0的情况，因为此时不将此种情况合并进链表即可，不需要额外考虑删除结点
                    a=a->next;
                    b=b->next;
            }
        }

        cout<<count<<endl;
        for(node* p=head;p!=nullptr;p=p->next) {
            cout<<p->id<<" "<<p->num<<endl;
        }

        clear(headA);             //不能写clear(a)，因为a，b在循环后一定变成了nullptr
        clear(headB);             //所以让a、b 负责移动，而 headA、headB 负责记录链表起点，再释放内存
        clear(head);
    }
}
```

**解析**

两条链表的编号本身已经各自严格递增，最直接高效的方法就是**双指针归并**：用游标 `a`、`b` 分别指向两条链表当前未处理的头结点，每轮把编号更小的一端尾插到新链表，时间复杂度 $O(n + m)$，既不需要重新排序，也不需要破坏原链表结构。

遇到相同编号时，代码先算 `sum = a->num + b->num`，只有 `sum != 0` 才把该编号尾插进结果链；和为 `0` 时直接跳过，等价于把「建链后再删除结点」化简为「根本不插入」。循环内的 5 个分支完整覆盖所有状态：

| 分支条件 | 含义 | 结果链操作 | 指针推进 |
| --- | --- | --- | --- |
| `a == nullptr` | A 链已空，剩余全在 B 链 | 尾插 `b`，`count++` | `b = b->next` |
| `b == nullptr` | B 链已空，剩余全在 A 链 | 尾插 `a`，`count++` | `a = a->next` |
| `a->id > b->id` | B 当前编号更小 | 尾插 `b`，`count++` | `b = b->next` |
| `a->id < b->id` | A 当前编号更小 | 尾插 `a`，`count++` | `a = a->next` |
| `a->id == b->id` | 两边编号相同 | 仅当 `sum != 0` 时尾插并 `count++` | `a`、`b` 同时后移 |

全部记录处理完后，直接输出 `count` 与结果链表；如果所有编号两两抵消，`count` 为 `0`，只输出一行 `0`。

**易错点**

- **判空分支必须排在比较 `id` 前面**：当 `n == 0`、`m == 0` 或其中一条链提前遍历完时，如果先判断 `a->id > b->id`，就会解引用空指针导致运行时崩溃。
- **同编号抵消时指针仍必须后移**：`a = a->next; b = b->next;` 必须放在 `if (sum != 0)` 之外；一旦误放进 `if` 里面，遇到 `sum == 0` 时两个游标停在原地，程序立刻死循环。
- **`count` 只在真正尾插时自增**：被抵消跳过的编号不计入 `count`，否则首行条数与后面的输出行数不一致。
- **释放要用 `headA`、`headB` 而非 `a`、`b`**：`while` 退出时 `a` 和 `b` 必然都已变为 `nullptr`，必须用一直停在表头的 `headA`、`headB` 来 `clear`，否则原链表内存全部泄漏。
- **`append` 中的判等符号**：判空条件应写 `head == nullptr`，漏写一个等号变成赋值会让逻辑出错。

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
#include<iostream>
using namespace std;
#include<string>

struct node {
    char ch;
    node* next;
};

void append(node*& head,node*& tail,char ch) {
    node* p=new node;
    p->ch=ch;
    p->next=nullptr;           //创建结点要记得初始化next

    if(head==nullptr) {
        head=p;
        tail=p;
    }else {
        tail->next=p;
        tail=p;
    }
}

node* list(string s) {
    node* head=nullptr;
    node* tail=nullptr;

    for(int i=0;i<s.size();i++) {
        append(head,tail,s[i]);
    }
    return head;
}

void clear(node* head) {
    while(head!=nullptr) {
        node* temp=head;
        head=head->next;
        delete temp;
    }
}

int main() {
    string s;
    while(getline(cin,s)) {      //cin>>s无法读取完整一行，遇到空格会停止
        node* a=list(s);
        int counta=0;
        int counte=0;
        int counti=0;
        int counto=0;
        int countu=0;

        for(node* p=a;p!=nullptr;p=p->next) {
            char c=p->ch;
            if(c=='A'||c=='a') {
                counta++;
            } else if(c=='E'||c=='e') {
                counte++;
            } else if(c=='I'||c=='i') {
                counti++;
            } else if(c=='O'||c=='o') {
                counto++;
            } else if(c=='U'||c=='u') {
                countu++;
            }
        }

        cout<<"A: "<<counta<<endl;
        cout<<"E: "<<counte<<endl;
        cout<<"I: "<<counti<<endl;
        cout<<"O: "<<counto<<endl;
        cout<<"U: "<<countu<<endl;

        clear(a);
    }
}

/*
主函数简化
int main() {
    string s;

    while(getline(cin,s)) {
        node* a=list(s);

        int count[5]={0};
        string vowels="AEIOU";

        for(node* p=a;p!=nullptr;p=p->next) {
            char c=p->ch;

            for(int i=0;i<5;i++) {
                if(c==vowels[i]||c==vowels[i]+('a'-'A')) {
                    count[i]++;
                    break;
                }
            }
        }

        for(int i=0;i<5;i++) {
            cout<<vowels[i]<<": "<<count[i]<<endl;
        }

        clear(a);
    }
}
*/
```

**解析**

输入的一行文本可以包含空格、数字和标点，因此不能按单词读入，必须用 `getline(cin, s)` 整行读取。题目要求按输入顺序存入单向链表，`list(s)` 借助尾插函数 `append` 依次建立字符结点，使链表与原字符串顺序一致。

建链完成后遍历一次链表，用 5 个互斥的 `if / else if` 分支同时匹配每个元音的大小写形式，非元音字符自动忽略，最后按 `A`、`E`、`I`、`O`、`U` 的固定顺序输出计数并释放链表。

代码末尾的注释版本把五个变量合并成 `count[5]` 和 `vowels = "AEIOU"`，借助 ASCII 大小写偏移 `'a' - 'A'`（值为 `32`）用循环消除重复分支，逻辑完全等价。

**易错点**

- **必须使用 `getline` 而不是 `cin >> s`**：`cin >> s` 遇到空格就会截断，整句输入会被拆成多个单词，不仅统计不全，还会输出多组错误结果。
- **新建结点不要漏掉 `p->next = nullptr`**：若不初始化，尾结点的 `next` 是未定义野指针，遍历到链表末尾时不会正常停下。
- **空行边界**：输入长度为 `0` 的空行时，`list(s)` 返回 `nullptr`，统计循环不执行，`clear(nullptr)` 安全返回，最终正常输出五个 `0`。
- **输出格式细节**：冒号为英文半角且后接一个空格（如 `A: 6`），五种元音即使计数为 `0` 也必须逐行输出。
- **大小写转换扩展提醒**：主代码显式比较 `c == 'A' || c == 'a'` 不依赖本地化设置；若改用 `<cctype>` 中的 `toupper(c)`，应先强转为 `unsigned char` 再传入，避免带符号负值字符触发未定义行为。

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
#include<iostream>
using namespace std;
#include<string>

struct node {
    int id;
    int age;
    char gender;
    node* next;
};

void append(node*& head,node*& tail,int id,int age,char gender) {
    node* p=new node;
    p->id=id;
    p->age=age;
    p->gender=gender;
    p->next=nullptr;

    if(head==nullptr) {
        head=p;
        tail=p;
    } else {
        tail->next=p;
        tail=p;
    }
}

node* remove(node*& head,node*& tail,int id) {   //让 remove()只负责摘下节点,不释放节点,并返回被摘下的节点地址
    node* previous=nullptr;

    for(node* p=head;p!=nullptr;previous=p,p=p->next) {    //for循环的第三部分可以包含多个表达式，用逗号隔开，按照从左到右的顺序执行
        if(p->id==id) {
            if(previous==nullptr) {
                head=p->next;
            } else {
                previous->next=p->next;
            }

            if(p==tail) {
                tail=previous;
            }

            p->next=nullptr;
            return p;
        }
    }
    return nullptr;
}

void output(node* head) {
    for(node* p=head;p!=nullptr;p=p->next) {
        cout<<p->id<<" "<<p->age<<" "<<p->gender<<endl;
    }
}

void count(node* head) {
    int countM=0;
    int countF=0;

    for(node* p=head;p!=nullptr;p=p->next) {
        if(p->gender=='M') {
                countM++;
        } else if(p->gender=='F') {
                countF++;
        }
    }
    cout<<countM<<" "<<countF<<endl;
}

void retire(node*& head,node*& tail,node*& retirehead,node*& retiretail) {
    for(node* p=head,*next=nullptr;p!=nullptr;p=next) {                //注意这里定义两个指针时，两个变量前面都需要有*
        next=p->next;                                                 //模板：遍历过程中可能删除或转移当前节点。 后面有remove

        if((p->gender=='M'&&p->age>=60)||(p->gender=='F'&&p->age>=55)) {
            node* temp=remove(head,tail,p->id);

            if(retirehead==nullptr) {
                retirehead=temp;
                retiretail=temp;
            } else {
                retiretail->next=temp;
                retiretail=temp;
            }

            cout<<temp->id<<" "<<temp->age<<" "<<temp->gender<<endl;
        }
    }
}

void clear(node* head) {
    while(head!=nullptr) {
        node* p=head;
        head=head->next;
        delete p;
    }
}

int main() {
    int n;
    while(cin>>n) {

        node* head=nullptr;
        node* tail=nullptr;
        node* retirehead=nullptr;
        node* retiretail=nullptr;

        for(int i=0;i<n;i++) {
            int id;
            int age;
            char gender;
            cin>>id>>age>>gender;

            append(head,tail,id,age,gender);
        }

        string cmd;
        while(cin>>cmd) {
            if(cmd=="output") {
                output(head);
            } else if(cmd=="count_gender") {
                count(head);
            } else if(cmd=="delete") {
                int id;
                cin>>id;
                delete remove(head,tail,id);
            } else if(cmd=="insert") {
                int id,age;
                char gender;
                cin>>id>>age>>gender;
                append(head,tail,id,age,gender);
            } else if(cmd=="retire") {
                retire(head,tail,retirehead,retiretail);
            } else if(cmd=="end") {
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

这道题把五项链表操作拆成独立函数，最巧妙的设计是**把「摘链」和「销毁」拆开**：`remove()` 只负责把目标结点从在职链表断开、把 `p->next` 置空并返回结点指针，而不调用 `delete`。

这样 `delete` 命令可以直接 `delete remove(...)`，而 `retire` 命令能直接把同一个结点尾插进退休链表，既复用逻辑，又避免重新分配内存。

六条命令在主循环中的职责对应如下：

| 命令 | 调用函数 | 链表变化与输出 |
| --- | --- | --- |
| `output` | `output(head)` | 顺序打印在职链表；空链不输出 |
| `count_gender` | `count(head)` | 统计 `M`、`F` 人数并输出一行 |
| `insert id age gender` | `append(...)` | 尾插新结点到在职链表，无输出 |
| `delete id` | `delete remove(...)` | 摘下并释放匹配结点；未找到时不操作 |
| `retire` | `retire(...)` | 移出达龄职工到退休链尾，仅输出本次退休者 |
| `end` | `break` | 结束本组命令并释放两条链表 |

`retire` 的核心难点在于「一边遍历、一边把当前结点移走」。代码在进入判断前先执行 `next = p->next` 记住后继位置，随后再摘除并转移 `p`，保证循环不会断链：

```text
在职链:  ... → prev → [ p ] ──(先存 next)──▶ next → ...
                        │
                        │ remove 摘除并置 p->next = nullptr
                        ▼
退休链:  ... → retiretail ──▶ [ p ] (新 retiretail)
```

因为题目保证初始和后续插入的职工编号均不重复，且规模 $n \le 100$，所以在 `retire` 里按 `p->id` 调用 `remove` 总能精确摘下当前结点，运行开销也很小（若数据规模更大，可在遍历时同步维护前驱指针就地摘链，把单次 `retire` 从 $O(n^2)$ 降为 $O(n)$）。

**易错点**

- **遍历中摘结点必须先保存 `next`**：`remove` 会把 `p->next` 改成 `nullptr`，如果等摘完再写 `p = p->next`，循环会立刻中止并漏掉后面所有职工。
- **同句声明两个指针都要写 `*`**：`for (node* p = head, *next = nullptr; ...)` 中漏写第二个 `*` 会把 `next` 声明成 `node` 值对象而非指针，直接编译失败。
- **`remove` 不能漏改 `tail`**：删除尾结点时必须把 `tail` 退回到 `previous`（若原链表仅一个结点，`head` 与 `tail` 同步变空）；漏改 `tail` 会导致后续 `insert` 接到已删除或已移走的悬空结点上。
- **`delete` 未找到编号的安全性**：找不到时 `remove` 返回 `nullptr`，而 C++ 规定 `delete nullptr` 为安全空操作，不会崩溃。
- **`retire` 只打印本次新退休职工**：代码在每次摘下 `temp` 时立即输出，正好符合要求；切勿改成遍历打印整条 `retirehead`（连续执行多次 `retire` 时会重复输出历史退休人员）。
- **两链释放无重复**：退休结点已从在职链表摘离，结束时分别 `clear(head)` 和 `clear(retirehead)` 各自释放，不会发生二次 `delete`。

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
#include<iostream>
using namespace std;
#include<cmath>

struct point {
    double x;
    double y;
};

double distance(point p1,point p2) {
    double dx=p1.x-p2.x;
    double dy=p1.y-p2.y;

    return sqrt(dx*dx+dy*dy);
}

bool equal(double a,double b) {
    return fabs(a-b)<1e-8;
}

int main() {
    point A,B,C,D;

    while(cin>>A.x>>A.y>>B.x>>B.y>>C.x>>C.y>>D.x>>D.y) {
        double a=distance(A,B);
        double b=distance(C,B);
        double c=distance(C,D);
        double d=distance(D,A);

        double e=distance(A,C);
        double f=distance(B,D);

        if(equal(a,c)&&equal(b,d)&&equal(e,f)) {
            if(equal(a,b)) {
                cout<<"Square"<<endl;
            } else {
                cout<<"Rectangle"<<endl;
            }
        } else {
            cout<<"Other Quadrilateral"<<endl;
        }
    }
    return 0;
}
```

**解析**

如果用斜率判断两条边是否垂直，既要特判斜率不存在的竖直线，又要处理旋转任意角度的斜放图形（例如顶点 `(0,0)、(1,1)、(0,2)、(-1,1)` 构成的斜正方形）。改用**边长与对角线长度**判定则完全与旋转角度无关，也自然契合题目要求编写两点距离函数的设计。

题目保证四点按顺时针或逆时针顺序给出，且构成非退化、无自交的四边形。由此四条边必然依次是 `AB(a)`、`BC(b)`、`CD(c)`、`DA(d)`，两条对角线必然是 `AC(e)`、`BD(f)`，判定逻辑层层递进：

| 满足的几何条件 | 代码表达式 | 推出形状 |
| --- | --- | --- |
| 两组对边分别相等 | `equal(a, c) && equal(b, d)` | 平行四边形 |
| 上述条件 + 两条对角线相等 | `&& equal(e, f)` | 矩形（含正方形） |
| 矩形 + 邻边相等 | `equal(a, b)` | `Square` |
| 矩形 + 邻边不等 | `!equal(a, b)` | `Rectangle` |
| 不满足矩形条件 | 其余情况 | `Other Quadrilateral` |

因为距离计算经过 `sqrt` 开方，会产生极小的浮点舍入误差，所以不能用 `==` 直接比较，而是封装 `equal(a, b)` 判断 `fabs(a - b) < 1e-8`。

在坐标绝对值不超过 `1000` 的范围内，边长不超过 $2000\sqrt{2} \approx 2828$，`double` 的精度误差远小于 $10^{-8}$，这一容差足够稳妥。

**易错点**

- **不能用 `==` 比较 `double` 距离**：斜放正方形的边长常含 $\sqrt{2}$ 等无理数，浮点舍入可能导致理论上相等的两边在末位相差 $10^{-16}$，直接用 `==` 会误判成 `Other Quadrilateral`。
- **漏判对角线相等**：只看对边相等会把一般平行四边形误判为 `Rectangle`，只看四边相等会把一般菱形误判为 `Square`；在非退化简单四边形中，必须结合 `equal(e, f)` 才能锁定直角。
- **前提边界说明**：上述距离判定依托题目保证的「按边界顺序、非退化、无自交」前提；若推广到无此保证的通用场景，重合顶点或自交折线也可能满足对边和对角线相等，需额外检查边长非零且邻边点积为 `0`。
- **输出拼写与空格**：三个结果字符串区分大小写，其中 `Other Quadrilateral` 中间恰好有一个空格，多写或少写都会判错。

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
#include<iostream>
using namespace std;
#include<string>
#include<iomanip>

struct student{
    string name;
    double score;
};

int main() {
    int n;
    while(cin>>n) {
        student a[100];
        double max=0;       //将 max 初始化为一个比所有成绩都小的值

        for(int i=0;i<n;i++) {
            cin>>a[i].name>>a[i].score;

            if(a[i].score>max) {
                max=a[i].score;
            }
        }

        for(int i=0;i<n;i++) {
            if(a[i].score==max) {
                cout<<a[i].name<<" "<<fixed<<setprecision(2)<<a[i].score<<endl;
            }
        }
    }
    return 0;
}
```

**解析**

题目要求输出**所有**并列最高分的学生，并**保持输入顺序**。因此不能只记录一个最高分下标，也没必要把整个数组排序——排序反而可能打乱相同成绩的先后次序。代码采用最简洁的两遍线性扫描，时间复杂度 $O(n)$：

1. **第一遍扫描**：将所有学生的姓名和成绩依次读入结构体数组 `a[100]`（题目保证 $1 \le n \le 100$），同时用 `max` 维护当前最高分。
2. **第二遍扫描**：按原下标 `0` 到 `n - 1` 再次遍历，只要 `a[i].score == max` 就按两位小数格式输出，天然保留输入时的先后顺序。

**易错点**

- **`max = 0` 的适用前提**：本题成绩范围明确为 `0~100`，即使全员都是 `0` 分，第二遍 `0 == 0` 也能全部命中输出。但写通用程序时更稳妥的习惯是读完第一个学生后初始化 `max = a[0].score`，避免遇到允许负分的题目时漏掉全部输出。
- **不能边读边输出**：在读完所有 $n$ 条记录之前无法确定最终最高分，所以必须先把数据全部存进结构体数组再筛选。
- **浮点精确相等在这里可用**：`max` 是直接从某条原始记录 `a[k].score` 赋值而来，中间没有做任何浮点算术运算，因此输入中数值相同的成绩（如 `92.5` 与 `92.50`）读入后二进制表示一致，可以直接用 `==` 比较。
- **保留两位小数格式**：需要包含 `<iomanip>` 并同时使用 `fixed` 和 `setprecision(2)`；单写 `setprecision(2)` 控制的是有效数字总位数，会把 `92.5` 错打成 `92` 或科学计数法。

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
#include<iostream>
using namespace std;
#include<iomanip>

struct complex {
    double real;
    double imaginary;
};

void output(complex b) {
    cout<<fixed<<setprecision(2)<<b.real<<" "<<fixed<<setprecision(2)<<b.imaginary<<endl;
}

int main() {
    char ch;
    while(cin>>ch) {
        complex a[2];

        for(int i=0;i<2;i++) {
            cin>>a[i].real>>a[i].imaginary;
        }

        complex b;

        if(ch=='+') {
            b.real=a[0].real+a[1].real;
            b.imaginary=a[0].imaginary+a[1].imaginary;
            output(b);
        } else if(ch=='-') {
            b.real=a[0].real-a[1].real;
            b.imaginary=a[0].imaginary-a[1].imaginary;
            output(b);
        } else if(ch=='*') {
            b.real=a[0].real*a[1].real-a[0].imaginary*a[1].imaginary;
            b.imaginary=a[0].real*a[1].imaginary+a[1].real*a[0].imaginary;
            output(b);
        } else if(ch=='/') {
            b.real=(a[0].real*a[1].real+a[0].imaginary*a[1].imaginary)/(a[1].real*a[1].real+a[1].imaginary*a[1].imaginary);
            b.imaginary=(a[0].imaginary*a[1].real-a[0].real*a[1].imaginary)/(a[1].real*a[1].real+a[1].imaginary*a[1].imaginary);
            output(b);
        }
    }

    return 0;
}


/*
调用复数标准库
#include<iostream>
#include<iomanip>
#include<complex>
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

使用switch语句
#include<iostream>
#include<iomanip>
using namespace std;

struct C { double r, i; };

C calc(char op, C a, C b) {
    switch (op) {
        case '+': return {a.r + b.r, a.i + b.i};
        case '-': return {a.r - b.r, a.i - b.i};
        case '*': return {a.r * b.r - a.i * b.i, a.r * b.i + b.r * a.i};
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

用结构体 `complex` 把实部和虚部打包后，程序只需按运算符分成四个互斥分支，套用复数四则运算公式即可。设两个复数为 $z_1 = a + bi$ 与 $z_2 = c + di$：

| 运算 | 实部 | 虚部 |
| --- | --- | --- |
| $z_1 + z_2$ | $a + c$ | $b + d$ |
| $z_1 - z_2$ | $a - c$ | $b - d$ |
| $z_1 \times z_2$ | $ac - bd$ | $ad + bc$ |
| $\dfrac{z_1}{z_2}$ | $\dfrac{ac + bd}{c^2 + d^2}$ | $\dfrac{bc - ad}{c^2 + d^2}$ |

除法通过分子分母同乘分母的共轭复数 $c - di$ 化实，题目保证除数不为 $0$，因此分母 $c^2 + d^2 > 0$ 恒成立。输入时 `while (cin >> ch)` 自动跳过空白和换行，正好兼容「先读运算符，再分两行读两个复数」的格式。

代码末尾的注释还展示了两种更紧凑的写法：一是直接调用标准库 `<complex>`；二是用 `switch` 封装 `calc` 函数，并提前算出公共分母 `d = b.r * b.r + b.i * b.i`，避免把长公式写两遍。

**易错点**

- **负零 `-0.00` 问题**：题目要求数学上的零输出为 `0.00`。浮点计算得到 `-0.0` 或绝对值极小的负数（例如 `-0.001` 四舍五入到两位小数）时，`fixed << setprecision(2)` 可能打印出 `-0.00`；原代码未做归零修正，提交时建议在输出前对 `fabs(x) < 5e-3`（或 `x == 0`）赋为 `0.0`。
- **乘除法公式符号极易写反**：乘法实部因 $i^2 = -1$ 是 `ac - bd` 而非相加；除法虚部分子是 `bc - ad`（即 `a[0].imaginary * a[1].real - a[0].real * a[1].imaginary`），不要错写成 `ad - bc`。可用 $(1+2i)(3+4i) = -5+10i$ 与 $\dfrac{1+2i}{3+4i} = 0.44+0.08i$ 快速验算。
- **结构体名与标准库冲突**：主代码把结构体命名为 `complex`，在未包含 `<complex>` 时可以编译；一旦同时写了 `#include <complex>` 和 `using namespace std;`，就会与 `std::complex` 产生命名二义性。
- **输入顺序**：每组数据先给运算符、后给两个复数，读取顺序不要写反。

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
#include<iostream>
using namespace std;

int move(int num) {
    int n=num<<1;
    return n;
}

int main() {
    int num;
    while(cin>>num) {
        cout<<move(num)<<endl;
    }
    return 0;
}

/*
旧版 C++ 标准并没有为负数左移规定这种行为。兼容：
#include <iostream>
using namespace std;

int move(int num) {
    if(num >= 0) {
        return num << 1;
    } else {
        return -((-(num + 1)) << 1) - 2;
    }
}

int main() {
    int num;
    while(cin >> num) {
        cout << move(num) << endl;
    }
    return 0;
}
*/
```

**解析**

在二进制补码表示中，将所有位整体左移 1 位、最低位补 `0`，相当于每一位的权重都乘以 $2$，因此 `num << 1` 对应数学上的 $\text{num} \times 2$。

题目限定输入范围 $-1073741824 \le \text{num} \le 1073741823$（即 $[-2^{30},\, 2^{30}-1]$），保证乘 $2$ 后的结果严格落在 32 位有符号 `int` 区间 $[-2^{31},\, 2^{31}-1]$ 内，不会溢出。

主函数用 `while (cin >> num)` 逐行读入并调用 `move(num)` 输出结果。值得一提的是末尾注释里的旧标准兼容写法：对负数先算 `-(num + 1)` 把它映射到非负区间 $[0,\, 2^{30}-1]$，对其安全左移一位后再还原符号并减 `2`：

$$-\bigl((-(num + 1)) \ll 1\bigr) - 2 = -\bigl(2(-(num + 1))\bigr) - 2 = 2(num + 1) - 2 = 2\cdot num.$$

即使在最小边界 `num = -1073741824`（$-2^{30}$）处，中间值 `-(num + 1) = 1073741823` 左移后为 `2147483646`，取负减 `2` 恰好得到 `-2147483648`（$-2^{31}$），全程无任何中间溢出。

**易错点**

- **负数左移的 C++ 标准差异**：C++20 起明确规定有符号左移按位进行（对 $2^{32}$ 取同余），`-5 << 1` 确定为 `-10`；但在 C++17 及更早标准中，对负数执行 `<<` 属于未定义行为。若评测环境使用旧标准，可采用注释中的非负转换写法。[C++17 移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) · [C++20 移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift)
- **函数名 `move` 的命名冲突隐患**：在 `using namespace std;` 环境下，若间接引入了 `<utility>`，`move` 可能与标准库 `std::move` 产生重载歧义，平时编写函数建议命名为 `shiftLeft` 等更具体的名称。
- **移位运算符优先级**：`<<` 的优先级低于 `+`、`-`，如果在 `cout` 中直接输出表达式，必须加括号写成 `cout << (num << 1)`，否则会被解析成先输出 `num` 再输出 `1`。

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
#include<iostream>
using namespace std;

void print(int n) {
    for(int i=31;i>=0;i--) {
        cout<<((n>>i)&1);
    }
    cout<<endl;
}

int main() {
    int n;
    while(cin>>n) {
        cout<<"before shift:  ";
        print(n);

        n>>=4;
        cout<<"after shift:  ";
        print(n);
    }
}

/*
兼容旧版本 主函数：
将有符号整数转换成无符号整数，在32位环境下，可以得到原整数对应的32位补码数值
而无符号整数的右移规则在新旧 C++ 标准中都是明确的：高位补0，低位丢弃。
所以我们只需要在原数为负数时，手动将最高4位变成1。
手动补1：
0xF0000000 是一个十六进制数，对应的32位二进制为：
1111 0000 0000 0000 0000 0000 0000 0000

int main() {
    int num;
    while(cin >> num) {
        unsigned int n = num;

        cout << "before shift: ";
        print(n);

        n = n >> 4;

        if(num < 0) {
            n = n | 0xF0000000;
        }

        cout << "after shift:  ";
        print(n);
    }
}
*/
```

**解析**

这道题包含两个动作：一是把 32 位整数的二进制补码从高位到低位逐位打印出来，二是把原数算术右移 4 位再打印一次。

逐位提取的核心表达式是 `((n >> i) & 1)`：循环变量 `i` 从最高位 `31` 递减到最低位 `0`，先把第 `i` 位右移到最低位（第 `0` 位），再与 `1` 按位与屏蔽掉其他 31 位，结果必然是该位对应的 `0` 或 `1`。

完成移位前输出后，执行 `n >>= 4`，非负数高位补 `0`、负数高位补 `1`：

```text
 16: 0000...00010000  ──算术右移4位(高位补0)──▶  0000...00000001  (=  1)
-16: 1111...11110000  ──算术右移4位(高位补1)──▶  1111...11111111  (= -1)
```

如果担心旧版 C++ 标准对负数右移行为未强制规定，代码末尾注释给出了跨标准兼容写法：先把 `num` 转为 `unsigned int` 获取其 32 位补码位模式，无符号右移 `>> 4` 固定高位补 `0`，当原数 `num < 0` 时再用掩码 `0xF0000000`（高 4 位全 `1`、低 28 位全 `0`）按位或，手动完成符号位扩展。

**易错点**

- **冒号后的空格数（原主代码有一处偏差）**：题面规定 `before shift:` 后为 **1 个空格**、`after shift:` 后为 **2 个空格**，正好让两行的 32 位二进制串左端对齐；原主代码第 1 行多打了一个空格（写了 `"before shift:  "`），而末尾注释版写对了 1 个空格，严格判空的 OJ 上提交前务必核对。
- **打印顺序与 `n >>= 4` 的原地修改**：`n >>= 4` 会直接覆盖原值 `n`，必须先打印移位前结果再移位。
- **`((n >> i) & 1)` 的括号不能省**：`<<` 的优先级高于 `&`，若漏掉最外层括号写成 `cout << (n >> i) & 1`，编译器会先计算 `cout << (n >> i)` 再对流对象做按位与，直接报错。
- **循环必须从 `31` 到 `0`**：最高位（符号位）在第 `31` 位，若写成 `i = 0; i < 32; i++`，打印出的二进制串会左右颠倒。
- **旧标准兼容性与 `print` 参数类型**：C++20 起统一规定有符号右移为算术右移，C++17 及更早版本中对负数右移属于实现定义。[C++17 移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) · [C++20 移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift) 采用末尾无符号兼容写法时，`print` 的形参也要同步改为 `unsigned int`（或 `uint32_t`），避免 `print(int)` 内部仍触发有符号右移，掩码宜写为无符号常量 `0xF0000000u`。

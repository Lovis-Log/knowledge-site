---
slug: "15-oj-homework-06"
title: "第六次作业（单链表、结构体与位运算）"
summary: "多项式乘积、大数相加、链表归并、元音统计、职工退休、四边形判定、最高分、复数运算与移位补码。"
updatedAt: "2026-12-01"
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

题面取自各 `.cpp` 顶部的注释。注释只写要求、没有给输入输出格式的，标「据代码归纳」；注释没提、又会影响提交的约束标 **待确认**。

## A

<!-- homework-topic: 单链表多项式乘法 -->

> **题目**　**单链表多项式乘法**
>
> 用单链表表示一元多项式，每个结点保存系数、指数和后继指针。读入两个多项式，各项交叉相乘（系数相乘、指数相加），合并同指数项，删除系数为 0 的项，按指数递减输出。
>
> 输入（据代码归纳）：多组，读到文件结束。每组先读第一个多项式的项数 `n`，再读 `n` 组 `系数 指数`；随后读第二个多项式的项数 `m`，再读 `m` 组 `系数 指数`。
>
> 输出（据代码归纳）：每组先输出一行乘积中非零项的个数，再按指数从大到小每行输出 `系数 指数`。
>
> 示例：第一个多项式是 `1` 项 `1 1`（即 $x$），第二个是 `1` 项 `2 0`（即 $2$），乘积为 $2x$ → 先输出 `1`，再输出 `2 1`。

**思路**　乘积的指数正好是「两个指数之和」，而指数是非负整数，所以可以把指数当数组下标：双重循环枚举所有项对，往 `sum[ea+eb]` 里累加 `ca*cb`，合并同指数和删除零系数就都不需要额外操作。最后从大到小扫一遍桶，非零的才建结点，链表的递减顺序由扫描方向保证。

**易错点**

- **高风险：桶的大小写死为 `sum[2001]`**，只对「两项指数之和落在 0–2000」成立。指数一旦可达 $10^6$，或允许负指数，`sum[e]` 就是越界写入或负下标，属于未定义行为，可能直接段错误。适用条件必须在题面里确认；修正思路是先读一遍求「两项指数之和的最大值」，按实际范围开桶（或用 `map<long long,long long>`），而不是假定 2000。
- 系数用 `long long` 存，但累加的是两个 `long long` 的乘积，乘积本身仍可能溢出；系数上界未给出。
- 桶法不依赖输入项的顺序。有序映射也能直接按指数归并，最后倒序输出。
- `n=0` 或 `m=0` 时循环体不执行，乘积为空，输出 `0` 后不再有行，符合「删除系数为 0 的项」的语义。
- 每组都 `destroy` 了三条链表，没有泄漏；但 `multiply` 里只用一条新链，原链表仍归 `main` 释放。

**待确认**：指数的取值范围（决定桶大小，也是原代码最可能崩的地方）、系数上界、输入是否保证同多项式内指数互不相同。

[A.cpp（Google Drive）](https://drive.google.com/file/d/1IHUFidhzfMEA0r96Zdfd2S9l6QZPVhlc/view?usp=drivesdk)

**原始代码**

```cpp
/*用单链表表示一元多项式,每个结点保存系数、指数和后继指针。计算两个多项式的乘积:各项交叉相乘,
系数相乘、指数相加;合并同指数项,删除系数为0的项,按指数递减输出。*/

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

## B

<!-- homework-topic: 大整数相加 -->

> **题目**　**大整数相加**
>
> 将两个非负十进制整数的每一位数字存入单向链表，从个位开始逐位相加并处理进位，按高位到低位输出结果。不得直接用基本整数类型保存整个大整数。
>
> 输入（据代码归纳）：多组，每行两个不含空格的数字串，读到文件结束。
>
> 输出（据代码归纳）：每组一行，两数之和。
>
> 示例：`123 89` → `212`；`999 1` → `1000`。

**思路**　建链时头插，链表头就是个位，恰好和「从低位开始加」的方向一致。相加时两个指针同时前进，`carry` 定义在循环外，因为本轮算出的进位要留给下一轮。结果每算出一位就头插一次，链表自然变成高位在前，输出时正序打印即可，不必再反转。

**易错点**

- `carry` 写在循环里面会被清零，最高位的进位直接丢失；这是本题最常见的错法。
- 循环条件必须包含 `carry != 0`。`999 + 1` 在两个链表都走完后还剩一位进位，只写 `a||b` 会得到 `000`。
- 进位 `sum/10` 与当前位 `sum%10` 的顺序要理清：先算 `carry` 再取余，两者都来自同一个 `sum`，不能先取余再改 `sum`。
- 前导零不会被消除：`000` 加 `0` 输出 `000`，而多数 OJ 期望 `0`。若要求规范的十进制表示，输出前跳过前导零，并为全零结果保留一位 `0`。
- 空串不会出现（`cin>>s` 读不到空串），所以 `add` 至少循环一次，不会返回空链表。
- 设两个数的位数为 $n$ 和 $m$，链表共用 $O(n+m)$ 空间，每个结点用 `int` 存一位。

**待确认**：两个数的位数上限、和是否允许前导零、输入是否为多组。

[B.cpp（Google Drive）](https://drive.google.com/file/d/1wzLltXzeF_Tk2MrZDuRU1r1Yhs4ieWG2/view?usp=drivesdk)

**原始代码**

```cpp
/*将 两 个 非 负 十 进 制 整 数 的 每 一 位 数 字 存 入 单 向 链 表 ,
从 个 位 开 始 逐 位 相 加 并 处 理 进 位 ,
按 高 位 到 低 位 输 出 结 果 。
不 得 直 接 用 基 本 整 数 类 型 保 存 整 个 大 整 数*/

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

## C

<!-- homework-topic: 有序链表归并计数 -->

> **题目**　**有序链表归并计数**
>
> 两条单链表中的记录均包含编号和数量，编号分别严格递增。合并为一条编号递增的链表：只在一条链表中出现的编号直接保留，相同编号的数量相加，相加结果为 0 时删除该编号。
>
> 输入（据代码归纳）：多组。每组先读 `n`，再读 `n` 组 `编号 数量`；再读 `m`，再读 `m` 组 `编号 数量`。
>
> 输出（据代码归纳）：每组先输出一行合并后的记录条数，再每行输出 `编号 数量`。
>
> 示例：`(1,5) (3,2)` 与 `(2,7) (3,-2)` → `1 5`、`2 7` 两条，先输出 `2`。

**思路**　编号各自有序，所以用双指针一次归并：谁小就先放谁，相等时把数量相加，非零才追加。因为结果链是按「被追加的顺序」建的，天然递增，不需要再排序。同编号相加为 0 时直接跳过，省掉了结点的插入与删除。

**易错点**

- `while(a!=nullptr||b!=nullptr)` 的循环体里必须先处理「某一边已经走空」的情况，否则 `b->id` 会对空指针解引用。两种空链表情况都要在比较 `a->id` 与 `b->id` 之前处理。
- 相等且和为 0 时，`a=a->next; b=b->next;` 必须写在 `if(sum!=0)` 的外面；写进里面会让两个指针停在原地，死循环。
- 条数 `count` 只在真正 `append` 时自增，被合并掉的编号不计入，否则输出的条数和实际行数对不上。
- 释放只能用 `headA`、`headB`：`a`、`b` 是移动指针，循环结束时必然都是 `nullptr`，`clear(a)` 什么也释放不了。
- 前提是「各自严格递增」。若某条链表内部出现重复编号，同一编号会作为两条记录并存，「相关编号相加」这一步就漏掉了。
- 两个输入链表都为空时输出 `0` 且不输出记录，循环一次也不进，仍然是正确结果。

**待确认**：数量是否可能为负（决定「相加为 0」是否只有抵消一种来源）、编号和数量的取值范围。

[C.cpp（Google Drive）](https://drive.google.com/file/d/1p_BJ2mT9rygrmEvhmp8SpOFaD2x89BA1/view?usp=drivesdk)

**原始代码**

```cpp
/*两条单链表中的记录均包含编号和数量,编号分别严格递增。
合并为一条编号递增的链表:只在一条链表中出现的编号直接保留,
相同编号的数量相加,相加结果为0时删除该编号。*/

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

## D

<!-- homework-topic: 链表统计元音 -->

> **题目**　**链表统计元音**
>
> 按输入顺序将字符存入单向链表，统计 A、E、I、O、U 五种元音字母的数量，统计不区分大小写。非元音字符不计数。
>
> 输入（据代码归纳）：多组，每行一整行文本（允许含空格），读到文件结束。
>
> 输出（据代码归纳）：每组固定五行，依次为 `A: n`、`E: n`、`I: n`、`O: n`、`U: n`。
>
> 示例：`Hello World` → `A: 0`、`E: 1`、`I: 0`、`O: 2`、`U: 0`。

**思路**　一行文本可能带空格，所以必须 `getline` 整行读入；建链按输入顺序头插会反转，但这里只计数、不看顺序，尾插只是为了让链表与原文一致。计数用五个互斥分支，大小写各判一次。

**易错点**

- 用 `cin>>s` 会在第一个空格处截断，`Hello World` 只统计到 `Hello`；注释里已经点出这一点，改用 `getline` 是必须的。
- 只有 `getline` 单独使用时才不用处理残留换行。如果同一程序里先有 `cin>>n`，第一行 `getline` 会读到空串，要先 `cin.get()` 吃掉换行。
- 空行会建出空链表，`clear(nullptr)` 安全，输出五个 0，这通常是期望行为。
- 大小写判断写成了 `c=='A'||c=='a'` 的显式比较，不受本地化影响；若换成 `toupper(c)`，必须先转 `unsigned char`，否则负值字符是未定义行为。
- 计数完全可以只遍历字符串，建链表是题目要求，不是算法需要；所以这里的复杂度 $O(n)$ 与是否建链无关。
- `\r`（若文件未经文本模式转换）不是元音，本就不影响结果。

**待确认**：文本的最大长度、大小写混合以外是否可能出现其他字母（如带重音的字符）。

[D.cpp（Google Drive）](https://drive.google.com/file/d/1aF0CDzNkSDSKAbWrXTc4d9WRMJiMOOhn/view?usp=drivesdk)

**原始代码**

```cpp
/*按 输 入 顺 序 将 字 符 存 入 单 向 链 表 , 统 计 A 、 E 、 I 、 O 、 U
五 种 元 音 字 母 的 数 量 , 统 计 不 区 分 大 小 写 。 非 元 音 字 符 不 计 数*/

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

## E

<!-- homework-topic: 职工链表增删与退休 -->

> **题目**　**职工链表增删与退休**
>
> 建立包含编号、年龄、性别的职工单向链表，分别实现遍历输出、统计男女职工人数、尾部插入、按编号删除，以及退休处理。退休条件统一为男性年龄 ≥60 岁或女性年龄 ≥55 岁。将退休结点从在职链表移入另一条链表，并保持原先后顺序。
>
> 输入（据代码归纳）：多组。每组先读 `n`，再读 `n` 组 `编号 年龄 性别`（性别为 `M`/`F`）；随后读若干条命令，直到 `end` 结束本组：`output` 输出在职链表；`count_gender` 输出 `男 女` 两个计数；`delete 编号`；`insert 编号 年龄 性别`；`retire` 执行退休处理。
>
> 输出（据代码归纳）：`output` 每行 `编号 年龄 性别`；`count_gender` 一行两个整数；`retire` 按原链表顺序每行输出一个被移出的职工。
>
> 示例：`1 60 M` 在 `retire` 后从在职链表消失，并输出 `1 60 M`。

**思路**　把「摘链」和「销毁」拆开：`remove` 只负责从链表里剪下一个结点并返回它的地址，`next` 已置空；调用方决定是 `delete`（按编号删除）还是接到退休链表尾部（退休）。`retire` 在遍历时先保存 `next` 再删除当前结点，这样即使当前结点被移走，循环也能接着走。

**易错点**

- 遍历中删除当前结点，必须先把 `next` 存下来；`remove` 会把 `p->next` 置成空，事后再读就丢了后半段。
- `for(node* p=head,*next=nullptr; ...)` 两个变量前都要写 `*`，漏一个会编译失败或类型不符。
- `remove` 里两处 `tail` 修正不能漏：删除尾结点时 `tail` 要退回 `previous`；删除唯一结点时 `head`、`tail` 同时变空。
- `delete remove(head,tail,id)` 在编号不存在时 `delete nullptr` 是安全无操作，不会崩。
- **高风险：`retire` 按编号回头再查找**。`remove(head,tail,p->id)` 是从表头找「第一个该编号」的结点，而 `p` 是遍历时遇到的结点。若链表里编号唯一，两者必是同一个；一旦出现重复编号，可能摘错人，把不该退休的结点移进退休链表，同时把该退休的留在原地。遍历时同时保留前驱指针，就能在 $O(1)$ 时间内摘下当前结点并修正头尾指针。
- `retire` 为每个符合条件的结点从表头重扫，最坏耗时 $O(n^2)$。遍历时就地摘链、按顺序追加到退休链表，耗时可降为 $O(n)$。
- `retire` 输出的是「被移出的结点」，顺序与遍历顺序一致，也就等于原链表顺序；不要改成输出退休链表整体。
- 每组结束两条链表都 `clear`，被移走的结点只归退休链表，不会重复释放。
- 命令读到 `end` 才结束本组，之后回到 `while(cin>>n)` 读下一组；文件末尾没有 `end` 时内层循环靠 `cin` 失败退出。

**待确认**：编号是否唯一（决定 `retire` 是否安全）、`n` 的上限、退休链表是否还需要其他输出。

[E.cpp（Google Drive）](https://drive.google.com/file/d/1mvNg454y4s8f2iW4QOMrEnLBlOdkP03B/view?usp=drivesdk)

**原始代码**

```cpp
/*建立包含编号、年龄、性别的职工单向链表，分别编写函数实现遍历输出、统计男女职工人数、尾部插入、按编号删除
，以及退休处理。退休条件统一为男性年龄≥60岁或女性年龄≥55岁。将退休结点从在职链表移入另一条链表，并保持原先后顺序。*/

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

## F

<!-- homework-topic: 四边形形状判定 -->

> **题目**　**四边形形状判定**
>
> 用结构体表示平面上的点，按边界顺序输入四个顶点，判断图形是正方形、非正方形的矩形，还是其他四边形。要求定义以点结构体为参数的两点距离函数。
>
> 输入（据代码归纳）：多组，每组 8 个实数 `x1 y1 x2 y2 x3 y3 x4 y4`，读到文件结束。
>
> 输出（据代码归纳）：每组一行，`Square`、`Rectangle` 或 `Other Quadrilateral`。
>
> 示例：`0 0 1 0 1 1 0 1` → `Square`；`0 0 2 0 2 1 0 1` → `Rectangle`；`0 0 2 0 2 1 1 1` → `Other Quadrilateral`。

**思路**　顶点按边界顺序给，四条边就是 `AB`、`BC`、`CD`、`DA`，两条对角线是 `AC`、`BD`。判定只用三个等式：两组对边分别相等，且两条对角线相等。在四个顶点互异且边界不自交的非退化四边形中，对边相等可推出平行四边形，再由对角线相等推出矩形；再补一条「邻边相等」就升级为正方形。全程只用距离，不需要角度和斜率。

**易错点**

- **高风险：没有排除退化图形**。取 `0 0 / 0 0 / 1 0 / 1 0`：此时 `AB=0`、`CD=0`、`BC=1`、`DA=1`、两条对角线都是 1，三个等式全部成立，`a!=b` 于是输出 `Rectangle`——而实际只是重叠的一条线段。自交图形也一样：`0 0 / 1 1 / 0 1 / 1 0` 是个「蝴蝶结」，`AB=CD=√2`、`BC=DA=1`、`AC=BD=1`，同样三项全中，也被判成矩形。可以改用邻边向量判断，先检查各边长度非零，再逐个检查相邻两条边的点积是否在容差内接近 0。对于这两个反例，重合顶点会触发零边长检查，自交的例子则通不过垂直检查。
- **高风险：浮点容差用的是「距离上的绝对误差」**。`fabs(a-b)<1e-8` 在坐标量级 $10^9$ 时不可靠：`sqrt` 的相对误差约 $10^{-16}$，绝对值可到 $10^{-7}$，正确的矩形会被判成其他。修正思路是比较平方距离（连开方都省掉），并用相对容差，如 `fabs(a-b) <= 1e-9 * max(1.0, max(a,b))`。
- 判定依赖「按边界顺序输入」。若四点乱序，对边/对角线的对应关系就错了，`0 0 1 0 0 1 1 1` 这种顺序会直接判错。
- 菱形（四边相等、对角线不等）会落到 `Other Quadrilateral`。按题面「正方形 / 非正方形矩形 / 其他」的三分法，这是正确结果，不是漏判。
- 输入是实数，用 `>>` 读 `double` 即可；不要用 `%d` 或 `int` 变量接。
- 三个输出串的大小写与空格必须与样例一致，`Other Quadrilateral` 中间是一个空格。

**待确认**：坐标是否可能非整数、坐标绝对值范围（决定容差怎么取）、是否可能出现退化输入。

[F.cpp（Google Drive）](https://drive.google.com/file/d/1p4f2glk--riZOE99hwz7Ix1_iS3UfOKG/view?usp=drivesdk)

**原始代码**

```cpp
/*用结构体表示平面上的点，按边界顺序输入四个顶点，判断图形是正方形、
非正方形的矩形，还是其他四边形。要求定义以点结构体为参数的两点距离函数。*/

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

## G

<!-- homework-topic: 并列最高分 -->

> **题目**　**并列最高分**
>
> 将学生姓名和成绩存入结构体数组，寻找最高成绩，并按输入顺序输出所有并列最高分的学生。
>
> 输入（据代码归纳）：多组，每组先读 `n`，再读 `n` 组 `姓名 成绩`（成绩可含小数）。
>
> 输出（据代码归纳）：每组按输入顺序每行输出 `姓名 成绩`，成绩保留两位小数。
>
> 示例：`3` / `Tom 88` / `Amy 95` / `Bob 95` → `Amy 95.00`、`Bob 95.00`。

**思路**　读入的同时用 `max` 维护当前最高分，读完再顺序扫第二遍，等于 `max` 的就输出。两遍都是线性的，输出顺序天然与输入一致，不需要排序。

**易错点**

- **真实缺陷：`double max=0` 隐含「成绩非负」**。如果数据里有负分（例如百分制折算后的加分项），最高分是负数时循环一次都不会命中，整组没有输出。修正思路是把 `max` 初始化为第一个学生的成绩，而不是 0。
- `a[i].score==max` 是浮点精确比较。这里比较的是原样读入的 `double`，例如 `90.5` 与 `90.50` 读入后会得到相同的值。若成绩来自计算，而题意按两位小数判断并列，应先把成绩按题意舍入后再比较。
- 结构体数组定长 `student a[100]`，`n>100` 直接越界写坏栈；题面没给 `n` 上限时这是隐患，用 `vector` 最稳。
- `fixed` 与 `setprecision(2)` 会让后续浮点输出保留两位小数。
- 找到最高分后按原下标再扫一次，就能保留并列学生的输入顺序。

**待确认**：`n` 的上限、成绩取值范围（是否可能为负）、姓名是否含空格。

[G.cpp（Google Drive）](https://drive.google.com/file/d/1-tiGFd8GToYmOOVQJw8SzevZZN4IGGcI/view?usp=drivesdk)

**原始代码**

```cpp
/*将 学 生 姓 名 和 成 绩 存 入 结 构 体 数 组 , 寻 找 最 高 成 绩 ,
并 按 输 入 顺 序 输 出 所 有 并 列 最 高 分 的 学 生*/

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

## H

<!-- homework-topic: 复数四则运算 -->

> **题目**　**复数四则运算**
>
> 用结构体表示复数，输入两个复数和运算符，计算第一个复数与第二个复数的加、减、乘或除运算。
>
> 输入（据代码归纳）：多组，每组先读一个运算符字符（`+`、`-`、`*`、`/`），再读 4 个实数 `实部1 虚部1 实部2 虚部2`，读到文件结束。
>
> 输出（据代码归纳）：每组一行 `实部 虚部`，两部分都保留两位小数，中间一个空格。
>
> 示例：`+ 1 2 3 4` → `4.00 6.00`；`* 1 2 3 4` → `-5.00 10.00`；`/ 1 2 3 4` → `0.44 0.08`。

**思路**　按定义展开公式即可：加减逐分量运算；乘法 $(a+bi)(c+di)=(ac-bd)+(ad+bc)i$；除法分子分母同乘分母的共轭，分母变成 $c^2+d^2$ 这个实数。四个分支互斥，适合 `if/else` 或 `switch`。

**易错点**

- **除法没有检查除数为 0**。第二个复数是 `0 0` 时分母为 0，输出 `inf`/`nan`，不同平台打印结果还不一样。题面若保证除数非零则无碍，否则要先判 `real==0 && imaginary==0` 并按题意输出（本题未给约定）。
- 乘法的实部要减去 $bd$，因为 $i^2=-1$。可用 $(1+2i)(3+4i)=-5+10i$ 检查交叉项和符号。
- 除法虚部的符号是 `a.i*b.r - a.r*b.i`，符号写反是最典型的错。
- 结果接近 0 时会打印 `-0.00`（例如真值 $-10^{-3}$）。若 OJ 逐字符比较，需要在输出前把 `fabs(x) < 5e-3` 归零。
- 结构体名 `complex` 与 `<complex>` 里的 `std::complex` 同名。本文件没引入 `<complex>`，所以能编译；一旦同时 `#include <complex>` 和 `using namespace std`，`complex` 就产生歧义。
- 输入顺序是「先运算符、后数据」，与「先读四个数再读运算符」的直觉相反，按代码格式写。
- `while(cin>>ch)` 会把空白和换行当分隔符跳过，多组之间不需要额外处理。

**待确认**：除数是否保证非零、输入是否可能含 `%` 或其他运算符、输出对 `-0.00` 的要求。

[H.cpp（Google Drive）](https://drive.google.com/file/d/1Aod4cDyVowPKSYtERIAdPxTjBS8zoiZ-/view?usp=drivesdk)

**原始代码**

```cpp
/*用结构体表示复数,输入两个复数和运算符,计算第一个复数与第二个复数的加、减、乘或除运算。*/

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

## I

<!-- homework-topic: 左移一位 -->

> **题目**　**左移一位**
>
> 编写函数，用位运算求整数左移一位所对应的数值，即原数乘以 2。结果保证在 32 位有符号整数范围内。
>
> 输入（据代码归纳）：多组，每行一个整数，读到文件结束。
>
> 输出（据代码归纳）：每组一行结果。
>
> 示例：`21` → `42`；`-5` → `-10`。

**思路**　左移一位就是在二进制末尾补一个 0，等价于乘 2。题目保证结果落在 32 位有符号整数范围内，所以既不溢出，也不需要做边界判断，直接 `num<<1` 即可。

**易错点**

- **标准层面的坑：对负数左移在 C++20 之前是未定义行为**。C++20 起明确为「按位左移、移出的高位丢弃」，即结果与 $a\times2^b$ 在 $2^N$ 下同余，负数也有确定结果，`-5<<1` 得 `-10`。文件末尾注释另给了一种写法，先把负数化为 `-(num+1)`，对非负数移位后再恢复符号。[C++17 草案的移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) · [C++20 草案的移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift)
- 题目保证乘 2 的数学结果落在 32 位有符号整数范围内。C++20 的位移结果按类型位宽取同余值，有符号乘法溢出仍是未定义行为。
- `int` 一定是 32 位只是常见平台的约定，标准只保证至少 16 位；本题按 32 位假设。
- 函数里多了一层 `int n=num<<1; return n;`，等价于直接 `return num<<1;`，不影响结果，属于写法冗余。

**待确认**：评测使用的 C++ 标准版本，输入是否为多组。

[I.cpp（Google Drive）](https://drive.google.com/file/d/12RNWMeKGhtmYeB_ooP1JP1uJ3vBzr_uq/view?usp=drivesdk)

**原始代码**

```cpp
/*编写函数,用位运算求整数左移一位所对应的数值,即原数乘以2。结果保证在32位有符号整数范围内。*/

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

## J

<!-- homework-topic: 算术右移与补码 -->

> **题目**　**算术右移与补码**
>
> 将一个 32 位有符号整数算术右移 4 位，分别输出移位前后的 32 位二进制补码。右移时，非负数高位补 0，负数高位补 1。
>
> 输入（据代码归纳）：多组，每行一个整数，读到文件结束。
>
> 输出（据代码归纳）：每组两行：`before shift:  ` 加 32 位二进制串，`after shift:  ` 加 32 位二进制串。
>
> 示例：`16` → 移位前 `00000000000000000000000000010000`，移位后 `00000000000000000000000000000001`；`-1` → 前后都是 32 个 `1`。

**思路**　打印函数从第 31 位到第 0 位循环，每轮取 `(n>>i)&1`。关键是 `n>>i` 本身：有符号右移是算术右移，负数的高位会被符号位填满，因此高位取出来正好是 1，得到的就是补码表示，不需要先把数转成无符号。右移 4 位直接 `n>>=4`，打印同一个函数即可。

**易错点**

- **负数 `>>` 在 C++20 之前是「实现定义」**，由编译器决定补 0 还是补 1；C++20 起明确规定为算术右移（补符号位）。兼容旧标准时，可先转为 `std::uint32_t` 做逻辑右移，再对负数手动把最高 4 位置 1。[C++17 草案的移位规则](https://timsong-cpp.github.io/cppwp/n4659/expr.shift) · [C++20 草案的移位规则](https://timsong-cpp.github.io/cppwp/n4861/expr.shift)
- **打印宽度写死 31 到 0**，隐含 `int` 为 32 位。题目固定输出 32 位，可先转换成 `std::uint32_t`，再从第 31 位读到第 0 位。
- 用无符号版本时，`print` 的参数必须一起改成 `unsigned`，这样每次提取一位时都使用无符号右移。
- 构造高位掩码时显式使用无符号量，例如 `std::uint32_t{0xF0000000u}`。
- 输出前缀的空格数照抄代码：`"before shift:  "` 与 `"after shift:  "` 前面标号长度不同，后面都补了两个空格，两行并不会完全对齐。若 OJ 逐字符比对，必须原样保留。
- `n>>=4` 之后原来的值就没了，所以必须先打印一次再移位。

**待确认**：是否所有平台都按 32 位 `int` 编译（决定写死 31..0 是否正确）、输出前缀的空格是否与样例逐字符一致。

[J.cpp（Google Drive）](https://drive.google.com/file/d/19U1Y0eJHOufLx9A2zg0FVy5lOkfGUdCJ/view?usp=drivesdk)

**原始代码**

```cpp
/*将一个32位有符号整数算术右移4位,分别输出移位前后
的32位二进制补码。右移时,非负数高位补0,负数高位补1。*/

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

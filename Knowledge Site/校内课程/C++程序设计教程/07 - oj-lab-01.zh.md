---
slug: "07-oj-lab-01"
title: "第一次线下实验（条件分支、分类与计费）"
summary: "用条件分支处理分类、计费、时间差与方程求根。"
updatedAt: "2026-12-17"
content_type: "reference"
group: "homework"
displayNumber: "02"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1qm6T_UGDMynjY6lCzuw0XcwSBqxGOQVP"
---

**来源**　课后作业

截止 2026-10-11 ｜ A–H 共 8 题

## A

<!-- homework-topic: 判断三角形类型 -->

> **题目**　**判断三角形类型**
>
> 多组输入，每行三个实数 `a b c`，读到文件结束。每组输出一行类别：
>
> `Not a triangle` / `Equilateral triangle` / `Isosceles triangle` / `Right triangle` / `Scalene triangle`。
>
> `3 4 5` 输出 `Right triangle`，`1 2 3` 输出 `Not a triangle`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    double a,b,c;
    while (cin>>a>>b>>c) {

    if (a+b<=c||a+c<=b||b+c<=a) {
        cout<<"Not a triangle"<<endl;
    } else if (a==b&&b==c) {
            cout<<"Equilateral triangle"<<endl;
            } else if (a==b&&c!=a||a==c&&b!=a||b==c&&a!=b) {
                cout<<"Isosceles triangle"<<endl;
                } else if (a*a+b*b==c*c||a*a+c*c==b*b||b*b+c*c==a*a) {
                        cout<<"Right triangle"<<endl;
                        } else
                        cout<<"Scalene triangle"<<endl;
    }
    return 0;

}
```

**解析**

三边长可能无序，而且特殊三角形之间有包含关系（等边一定等腰），所以先用三角形不等式筛掉不能成三角形的数据，再按“等边、等腰、直角、其他”的顺序逐级判断，保证每组只输出一个类别。

**步骤**　`while (cin>>a>>b>>c)` 逐组读入三个实数。先检查 `a+b<=c || a+c<=b || b+c<=a`，三种两边之和全部写出，因为输入不保证 `c` 最大；任一成立就输出 `Not a triangle`。

通过后，`a==b && b==c` 输出等边；否则三组“恰好两边相等”的条件任一成立输出等腰；否则用三组平方和等式逐一尝试哪个角是直角；都不满足则输出不等边。

**边界**　`3 4 5`：任意两边之和大于第三边，三边不等，且 `3*3+4*4=25=5*5`，输出 `Right triangle`。`1 2 3` 中 `1+2<=3`，输出 `Not a triangle`。

`2 2 2` 先命中等边；`2 2 3` 命中等腰；`6 8 10` 命中直角。

**易错点**　等边也会满足两边相等，若把等腰判断放在等边前面，等边三角形会被误判成等腰。三边无序，三角形不等式和勾股定理都不能只检查 `a+b>c` 或只看 `a*a+b*b==c*c`，否则 `c` 不是最长边时会漏判。

程序用 `double` 的 `==` 直接比较：精确整数边长没有问题，但像是 `1 2 2.23606798` 这样的近似斜边，平方和与 `c*c` 不精确相等，会落到 `Scalene triangle`；两条相等的边同时又是直角边时，分支顺序会先输出 `Isosceles triangle`，不会再进入直角分支。

程序没有单独检查正数，但 `0 0 0` 这类输入会因 `0+0<=0` 先被归为 `Not a triangle`。

## B

<!-- homework-topic: 24 小时制时间差计算器 -->

> **题目**　**24 小时制时间差计算器**
>
> 多组输入，每行 `h1 m1 h2 m2`，输出 `Duration: X hours Y minutes`。
>
> 结束时刻早于开始时刻时视为跨过午夜。`10 30 12 10` 输出 `Duration: 1 hours 40 minutes`，`23 50 0 10` 输出 `Duration: 0 hours 20 minutes`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int h1,m1,h2,m2,X,Y;
    while (cin>>h1>>m1>>h2>>m2) {
        if (h1<h2&&m1>m2) {
            X=h2-h1-1;
            Y=(60-m1)+m2;
        } else if (h1<=h2&&m1<=m2) {
            X=h2-h1;
            Y=m2-m1;
        } else if (h1>h2&&m1>m2) {
            X=23-h1+h2;
            Y=60-m1+m2;
        } else if (h1>h2&&m1<=m2) {
            X=24-h1+h2;
            Y=m2-m1;
        } else  if (h1==h2&&m1>m2) {
            X=23;
            Y=60-m1+m2;
        }

        cout<<"Duration: "<<X<<" hours "<<Y<<" minutes"<<endl;
    }
    return 0;
}
```

**解析**

小时和分钟不能各自直接相减：分钟部分不够减时要向小时借 1 小时，结束时刻更早时还要把结束时刻看作跨过午夜。把“小时是否更大或相等”和“分钟是否够减”组合成五种情况，可以保证所有合法输入都恰好落入一支。

**步骤**　每组用 `while (cin>>h1>>m1>>h2>>m2)` 读入。分钟不够时（`m1 > m2`）分钟部分都写成 `60 - m1 + m2`；分钟够减时写成 `m2 - m1`。

小时部分按分支处理：同一小时段内且不借位（`h1 <= h2` 且 `m1 <= m2`）直接取 `h2 - h1`；结束小时更大但分钟不够（`h1 < h2` 且 `m1 > m2`）取 `h2 - h1 - 1`；跨午夜且分钟不够（`h1 > h2` 且 `m1 > m2`）取 `24 - h1 + h2 - 1`，即 `23 - h1 + h2`；跨午夜但分钟够（`h1 > h2` 且 `m1 <= m2`）取 `24 - h1 + h2`；起止小时相同但分钟不够（`h1 == h2` 且 `m1 > m2`）等价于跨午夜借位，小时固定为 23。

**边界**　`10 30 12 10` 满足 `h1<h2 && m1>m2`，走第一支，得 `X=12-10-1=1, Y=60-30+10=40`，输出 `Duration: 1 hours 40 minutes`。

`23 50 0 10` 满足 `h1>h2 && m1>m2`，得 `X=23-23+0=0, Y=60-50+10=20`。起止完全相同如 `8 15 8 15` 落入第二支，输出 `0 hours 0 minutes`。

`10 40 10 20` 落入第五支，得 `23 hours 40 minutes`。

**易错点**　第一支的小时差必须减 1，否则分钟借位后小时多算一小时。第五支 `h1==h2 && m1>m2` 不能省略：它不满足前四支中的任何一条，漏掉后 `X`、`Y` 会保留上一组的值（第一组则是未初始化值），输出错误。

由于每支都会给 `X`、`Y` 赋值，正常的五支覆盖下不会读到残留值。程序也假定输入的小时在 0–23、分钟在 0–59 内，没有做范围校验；输出中的 `hours`、`minutes` 不随数值 1 变单数。

## C

<!-- homework-topic: BMI 指数分类器 -->

> **题目**　**BMI 指数分类器**
>
> 首行组数 `n`，随后 `n` 行，每行 `w h`（体重在前，身高在后）。
>
> 每组输出 `<bmi> <分类>`，`bmi` 保留两位小数，分类取自 `Underweight` / `Normal weight` / `Overweight` / `Obesity`。
>
> `60 1.7` 输出 `20.76 Normal weight`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;
#include <iomanip>

int main() {
   int n;
   cin>>n;

   while (n--) {
    double h,w,bmi;
    cin>>w>>h;
    bmi=w/(h*h);

    cout<<fixed<<setprecision(2)<<bmi<<" ";

    if (bmi<18.5) {
        cout<<"Underweight"<<endl;
    } else if (bmi<24) {
        cout<<"Normal weight"<<endl;
    } else if (bmi<28) {
        cout<<"Overweight"<<endl;
    } else
    cout<<"Obesity"<<endl;
   }

   return 0;
}
```

**解析**

BMI 由体重除以身高的平方得到，按由小到大的阈值划分四档；用 `else if` 从低到高判断时，后面的分支自动继承前面已排除的下界。

**步骤**　先读组数 `n`，`while (n--)` 执行 `n` 轮，每轮读取 `w` 和 `h` 并计算 `bmi = w/(h*h)`。先用 `fixed << setprecision(2)` 输出保留两位小数的 `bmi` 和一个空格，再用未舍入的 `bmi` 判档：小于 18.5 为 `Underweight`，否则小于 24 为 `Normal weight`，否则小于 28 为 `Overweight`，其余为 `Obesity`。

**边界**　`60 1.7` 得到 `60/(1.7*1.7)≈20.7612`，输出 `20.76 Normal weight`。恰好等于阈值时走下一档：`bmi=18.5` 不小于 18.5，进入 `Normal weight`；`bmi=24` 进入 `Overweight`；`bmi=28` 进入 `Obesity`。

**易错点**　输入顺序是体重在前、身高在后，写成 `cin>>h>>w` 会把两者对调。`fixed<<setprecision(2)` 只改变输出的小数位，不改变 `bmi` 的值；判档使用原始 `bmi` 才能避免 `23.999` 显示成 `24.00` 却按四舍五入后的值误分类。

公式要求身高不为 0，程序未检查 `h==0` 或负数，除零会产生无穷或非数。`while (n--)` 依赖 `n` 为非负整数。

## D

<!-- homework-topic: 检查字符类型 -->

> **题目**　**检查字符类型**
>
> 逐个读入字符直到文件结束，每个字符输出一行类别：`Lowercase letter` / `Uppercase letter` / `Number` / `Other character`。换行符不输出。
>
> 输入 `aA1 ?`（行内有一个空格）输出五行，其中空格和 `?` 都是 `Other character`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    char ch;
    while (cin.get(ch)) {
        if (ch=='\n') continue;

        if (ch>=97&&ch<=122) {
            cout<<"Lowercase letter"<<endl;
        } else if (ch>=65&&ch<=90) {
            cout<<"Uppercase letter"<<endl;
        } else if (ch>=48&&ch<=57) {
            cout<<"Number"<<endl;
        } else
        cout<<"Other character"<<endl;
    }
    return 0;
}
```

**解析**

ASCII 编码中字母和数字各自连续排列，判断一个字符属于哪一类可以直接比较编码区间。空格、标点、换行也都是字符，需要逐个取出而不是按“单词”读取。

**步骤**　`while (cin.get(ch))` 每轮取一个字符，包括空格和换行。若读到换行符 `'\n'`，直接 `continue` 跳过。否则按区间判断：97–122 是小写字母，65–90 是大写字母，48–57 是数字；都不命中就归为 `Other character`。

每判断一个字符输出一行，用 `endl` 换行。

**边界**　输入 `aA1 ?` 依次读到 `a`（97，小写）、`A`（65，大写）、`1`（49，数字）、空格（32，其他）、`?`（63，其他），共输出五行；随后的换行符被 `continue` 跳过，不产生输出。

制表符、其他标点也属于“其他”。`'a'` 到 `'z'` 等字符字面量与这些 ASCII 区间等价。

**易错点**　用 `cin >> ch` 会跳过所有空白，行内空格根本读不到，输出会少一行。忘记跳过 `'\n'`，每个换行都会多输出一行 `Other character`。区间端点写错（例如把 `ch<=122` 写成 `ch<122`）会漏判 `z` 或把相邻字符划进来。

`cin.get(ch)` 读不到字符时返回空状态，循环自然结束。

## E

<!-- homework-topic: 包裹计费 -->

> **题目**　**包裹计费**
>
> 多组输入，每行 `weight zone`，`zone` 为 `A` 或 `B`。输出 `Total shipping fee is N`；地区不是 A、B 时输出 `Invalid zone`。
>
> 重量按整公斤向上取整后计费。`2.1 A` 输出 `Total shipping fee is 16`，`5 B` 输出 `Total shipping fee is 35`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;
#include <cmath>

int main() {
    char ch;
    double weight;
    while (cin>>weight>>ch) {
    int w=ceil(weight);


        if (ch=='A'&&w==1) {
       cout<<"Total shipping fee is "<<10<<endl;
        } else if (ch=='A'&&w>1) {
        cout<<"Total shipping fee is "<<(10+3*(w-1))<<endl;
        } else if (ch=='B'&&w==1) {
        cout<<"Total shipping fee is "<<15<<endl;
        } else if (ch=='B'&&w>1) {
        cout<<"Total shipping fee is "<<(15+5*(w-1))<<endl;
        } else
        cout<<"Invalid zone"<<endl;
    }
    return 0;
}
```

**解析**

重量按整公斤向上取整后，费用等于首重价格加上“超出首重的公斤数 × 续重单价”。A、B 两个地区首重和续重单价不同，分别写出对应公式。

**步骤**　`while (cin>>weight>>ch)` 逐组读入浮点重量和地区字符。`ceil(weight)` 向上取整后存进 `int w`，例如 `2.1` 变 `3`、`2.0` 变 `2`。

然后按地区和 `w` 分支：A 区 `w==1` 收 10，`w>1` 收 `10 + 3*(w-1)`；B 区 `w==1` 收 15，`w>1` 收 `15 + 5*(w-1)`；其余情况输出 `Invalid zone`。

**边界**　`2.1 A` 取整得 `w=3`，费用 `10+3*2=16`；`5 B` 得 `15+5*4=35`。`1 A` 输出 10，`1 B` 输出 15，`2.0 A` 输出 13。

重量为 0 时 `w=0`，例如 `0 A` 不满足 `w==1` 也不满足 `w>1`，程序输出 `Invalid zone`，把非法重量归到了地区错误；负重量同样落入 `else`。

地区字符区分大小写，`a` 也会进入 `else`。

**易错点**　`ceil` 声明在 `<cmath>` 中，若直接写 `int w = ceil(weight)` 也要记得包含该头文件。漏写 `w==1` 的独立分支或把条件写成 `w<=1`，会把 `w=0` 误当合法首重。

兜底 `else` 同时接住了“地区非法”和“重量非正”两种情况，输出文案都是 `Invalid zone`。计费金额是整数，直接以整数形式输出。

## F

<!-- homework-topic: 电影票价 -->

> **题目**　**电影票价**
>
> 读入年龄与节假日标记，`Y` 表示节假日。基础票价 60 元，节假日加 20 元，12 岁以下半价，65 岁及以上七折。
>
> 输出 `The ticket price is X`，`X` 保留一位小数。`10 Y` 输出 `The ticket price is 40.0`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;
#include <iomanip>

int main() {
    int age;
    double price=60;
    char ch;
    cin>>age>>ch;

        if (ch=='Y') {
        price+=20;
        }

        if (age<12) {
        price*=0.5;
        } else if (age>=65) {
        price*=0.7;
        }
    cout<<"The ticket price is "<<fixed<<setprecision(1)<<price<<endl;

    return 0;
}
```

**解析**

最终票价由基础价叠加节假日加价后再乘年龄折扣系数得到。先加价再打折，与先打折再加价结果不同，代码顺序对应前者。

**步骤**　读入整数 `age` 和字符 `ch`，把 `price` 初始化为 60。若 `ch=='Y'`，加 20；其他字符不改变价格。接着判断年龄：`age<12` 乘 `0.5`，否则若 `age>=65` 乘 `0.7`，12 到 64 岁保持原价。

最后设置 `fixed` 和 `setprecision(1)`，按 `The ticket price is X` 格式输出一位小数。

**边界**　`10 Y` 先加价得 80，再半价得 `40.0`；`10 N` 得 `30.0`；`70 Y` 得 `80*0.7=56.0`；`12 Y` 无年龄折扣，得 `80.0`；`64 N` 得 `60.0`；`65 N` 得 `42.0`。

若顺序反过来先打五折再加 20，`10 Y` 会得到 `50.0`，与题意不符。

**易错点**　`if (age<12)` 与 `else if (age>=65)` 互斥，两个区间不会同时命中；把两个判断都写成独立的 `if` 虽然此处也能工作（因为年龄不可能同时小于 12 又大于等于 65），但用 `else if` 更清楚地表达“否则”。

标记只有大写 `'Y'` 才加价，小写 `'y'` 会按非节假日处理。输出若漏掉 `fixed`，`setprecision(1)` 表示一位有效数字而不是一位小数。程序只调用了一次 `cin>>age>>ch`，只处理一组数据，多给的数据不会产生额外输出。

## G

<!-- homework-topic: 自动售货机 -->

> **题目**　**自动售货机**
>
> 读入商品编号与投币金额：`A` 3 元、`B` 5 元、`C` 2 元。
>
> 成交输出 `Purchase successful.Your change is N yuan.`；金额不足输出 `Insufficient funds.You are short by N yuan.`；编号非法输出 `Invalid item code.`。
>
> `A 3` 输出 `Purchase successful.Your change is 0 yuan.`
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    char ch;
    int n;
    cin>>ch>>n;

    if (ch=='A') {
        if (n>=3) {
            cout<<"Purchase successful.Your change is "<<(n-3)<<" yuan."<<endl;
        }
            else
            cout<<"Insufficient funds.You are short by "<<(3-n)<<" yuan."<<endl;

    }

    if (ch=='B') {
        int a=5;
        if (n>=5) {
            cout<<"Purchase successful.Your change is "<<(n-5)<<" yuan."<<endl;
        }
            else
            cout<<"Insufficient funds.You are short by "<<(5-n)<<" yuan."<<endl;

    }

    if (ch=='C') {
        int a=2;
        if (n>=2) {
            cout<<"Purchase successful.Your change is "<<(n-2)<<" yuan."<<endl;
        }
            else
            cout<<"Insufficient funds.You are short by "<<(2-n)<<" yuan."<<endl;

    }

    if (ch!='A'&&ch!='B'&&ch!='C') {
        cout<<"Invalid item code."<<endl;
    }

    return 0;
}
```

**解析**

三种商品价格固定，先根据编号确定价格，再比较投币金额与价格：够就找零，不够就补齐差额；编号不合法则单独报错。

**步骤**　读取编号 `ch` 和投币金额 `n`。三个独立 `if` 分别处理 `A`、`B`、`C`：每个分支内部判断 `n` 是否不小于对应价格（3、5、2），成立时输出成交句和 `n - 价格`，不成立时输出不足句和 `价格 - n`。

最后一个 `if` 检查 `ch` 不是三个合法编号中的任何一个，输出 `Invalid item code.`。由于条件互斥，三个商品分支和非法分支最多只有一个执行。

**边界**　`A 3` 满足 `3>=3`，找零 `3-3=0`，输出 `Purchase successful.Your change is 0 yuan.`；`A 2` 输出 `Insufficient funds.You are short by 1 yuan.`；`B 7` 输出找零 2；`C 1` 输出差额 1；`D 10` 输出 `Invalid item code.`。

负金额按不足处理，例如 `A -1` 得 `3-(-1)=4`。

**易错点**　句子中标点后的空格必须与代码逐字符一致：代码写成 `successful.Your` 和 `funds.You`，句号后没有空格，而 `yuan.` 前有一个空格。三个商品分支各自重复了一遍比较和输出，只有价格不同；`B`、`C` 分支里的 `int a` 声明了却没有使用。

编号比较区分大小写，`a` 会走非法分支。程序只读取一组输入。

## H

<!-- homework-topic: 一元二次方程实数根求解器 -->

> **题目**　**一元二次方程实数根求解器**
>
> 多组输入，每行 `a b c`，输出方程根的情况，数值保留两位小数：
>
> `Two distinct real roots: x1 = … , x2 = …` / `One real root: x = …` / `No real roots` / `Linear equation, one root:x= …` / `Infinite solutions` / `No solution`。
>
> `1 -3 2` 输出 `Two distinct real roots: x1 = 1.00, x2 = 2.00`。
>
> *根据代码整理，原题暂缺*

**解答**

```cpp
#include <iostream>
using namespace std;
#include <cmath>
#include <iomanip>

// 将 -0.0 统一转为 +0.0
double fixZero(double x) {
    if (x == 0.0) return 0.0;
    return x;
}

int main() {
    double a,b,c,d,x1,x2;

    cout<<fixed<<setprecision(2);

    while (cin>>a>>b>>c) {
        if (a==0&&b!=0) {
            cout<<"Linear equation, one root:x= "<<(-c/b)<<endl;
        } else if (a==0&&b==0) {
            if (c!=0) {
                cout<<"Infinite solutions"<<endl;
            } else
            cout<<"No solution" <<endl;
        } else {
            d=b*b-4*a*c;
            if (d>0) {
                x1=(-b-sqrt(d))/(2*a);
                x2=(-b+sqrt(d))/(2*a);
                cout<<"Two distinct real roots: x1 = "<<x1<<", x2 = "<<x2<<endl;
            } else if (d==0) {
                cout<<"One real root: x = "<<-b/(2*a)<<endl;
            } else
                cout<<"No real roots"<<endl;
        }
    }
    return 0;
}
```

**解析**

方程 `ax²+bx+c=0` 的形态由 `a` 是否为零决定：`a==0` 时退化为一次方程或恒等/矛盾式，必须先单独判断，否则除以 `2*a` 会除零；`a!=0` 时用判别式 `d=b*b-4*a*c` 的符号区分两个不等实根、重根和无实根。

**步骤**　进入循环前设置一次 `fixed` 和 `setprecision(2)`，后续所有输出都保留两位小数。每组读入 `a b c`：`a==0&&b!=0` 时输出 `Linear equation, one root:x= ` 和解 `-c/b`；`a==0&&b==0` 时根据 `c` 是否为零分别输出 `Infinite solutions` 或 `No solution`；否则计算 `d`：`d>0` 输出 `(-b-sqrt(d))/(2*a)` 与 `(-b+sqrt(d))/(2*a)`，`d==0` 输出单根 `-b/(2*a)`，`d<0` 输出 `No real roots`。

**边界**　`1 -3 2`：`d=9-8=1`，`x1=(3-1)/2=1.00`、`x2=(3+1)/2=2.00`，输出 `Two distinct real roots: x1 = 1.00, x2 = 2.00`。

`1 2 1` 的 `d=0`，输出 `One real root: x = -1.00`；`1 0 1` 的 `d=-4`，输出 `No real roots`；`0 2 -4` 输出一元一次根 `x= 2.00`。

**易错点**　当 `a==0&&b==0` 时，方程实际变成 `c=0`：`0 0 0` 对任意 `x` 都成立，应有无限多解，程序却因为 `c==0` 输出 `No solution`；`0 0 1` 实际无解，程序却输出 `Infinite solutions`。

原程序把这两句写反了。`a<0` 时分母 `2*a` 为负，按负号、正号顺序算出的 `x1` 会大于 `x2`，例如 `-1 3 -2` 输出 `x1 = 2.00, x2 = 1.00`。

直接用 `==` 比较 `a`、`b`、`d` 与零只对精确输入可靠，若数据由浮点运算得到或判别式接近零，可能无法命中 `d==0`。`fixZero` 函数虽然把 `-0.0` 改为 `0.0`，但在 `main` 中没有被调用，所以 `1 0 0` 会输出 `One real root: x = -0.00`。

一元一次分支的固定文本是 `one root:x= `，冒号后没有空格、等号后有空格，与二次方程分支的 `x = ` 格式不同。

## 方法小结

八道题都是“先分类、再计算”，可迁移的写法有三条：

- **分类要写全，兜底要有归属**：三角形先排退化再分档，包裹计费把非法地区和非法重量留给最后的 `else`。分支之间要么互斥，要么靠顺序保证不会同时命中。
- **输出格式是题面的一部分**：句号后有没有空格、冒号前后怎么排、保留几位小数，都要按样例逐字符核对，不能只看数值对不对。
- **浮点比较不能直接用 `==`**：直角判定、判别式、重根都属于这一类，先想清楚容差，或者干脆用精确的整数构造输入。

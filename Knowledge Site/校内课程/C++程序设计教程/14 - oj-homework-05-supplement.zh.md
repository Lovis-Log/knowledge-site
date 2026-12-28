---
slug: "14-oj-homework-05-supplement"
title: "第五次作业补充（字符串、模拟与前后缀）"
summary: "机器人指令、自除数、字符串解压、鞍点、亲密字符串与中心索引。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "09"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1mx24nA4JP7TznMqBTrNJXsLfDxnbgh3Q"
---

截止 2026-11-30 ｜ A–F 共 6 题

## A

<!-- homework-topic: 机器人指令 -->

> **题目**　**机器人指令**
>
> 有一个机器人初始位置在坐标原点 (0, 0)。输入一串由字符 'U' (Up), 'D' (Down), 'L' (Left), 'R' (Right) 组成的指令字符串，请计算机器人执行完所有指令后的最终坐标。假设：
>
> - 'U'：y 坐标加 1
> - 'D'：y 坐标减 1
> - 'L'：x 坐标减 1
> - 'R'：x 坐标加 1
>
> **输入**
>
> 多组测试数据，每组输入一行字符串（仅包含U,D,L,R四种字符)。
>
> **输出**
>
> 输出最终的(x, y)。
>
> **样例输入**
>
> ```text
> UDLR
> URURR
> ```
>
> **样例输出**
>
> ```text
> (0, 0)
> (3, 2)
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;

    while (cin >> s) {
        int x = 0, y = 0;

        for (int i = 0; i < s.size(); i++) {
            switch (s[i]) {
                case 'U':
                    y++;
                    break;
                case 'D':
                    y--;
                    break;
                case 'L':
                    x--;
                    break;
                case 'R':
                    x++;
                    break;
            }
        }

        cout << "(" << x << ", " << y << ")" << endl;
    }
}
```

**解析**

每条指令只让横坐标或纵坐标增减 $1$，直接遍历字符串并用 `switch` 映射到对应坐标即可：上下（`'U'`/`'D'`）改纵坐标 `y`，左右（`'L'`/`'R'`）改横坐标 `x`，时间复杂度 $O(|s|)$、额外空间 $O(1)$。

多组测试最容易犯的错误是把 `x`、`y` 声明在 `while` 外面却忘了清零，导致下一组从上一组的终点继续走；这里把它们放在循环体内，每组都干净地从 `(0, 0)` 重新出发。

> **易错点**：每个 `case` 后面的 `break` 不能漏，否则会穿透到下一个分支把刚加上的步数又减回去；横纵坐标的符号也要分清，`'L'` 是 `x--`、`'R'` 是 `x++`，上下只改 `y`。输出格式须核对逗号后的单个空格，如 `(3, 2)`。

## B

<!-- homework-topic: 自除数 -->

> **题目**　**自除数**
>
> 自除数是指可以被它包含的每一位数整除的数。例如，128 是一个自除数，因为128 % 1==0，128 % 2 == 0，128 % 8== 0。自除数不允许包含0。编写函数bool isSelfDividing(int n)，并输出给定范围[Left,Right] 内所有的自除数。
>
> **输入**
>
> 多组测试数据，每组输入两个整数Left和Right。
>
> **输出**
>
> 输出范围内所有的自除数，以空格分隔。
>
> **样例输入**
>
> ```text
> 1 22
> ```
>
> **样例输出**
>
> ```text
> 1 2 3 4 5 6 7 8 9 11 12 15 22
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

bool isSelfDividing(int n) {
    int b = n;

    while (b > 0) {
        int a;
        a = b % 10;
        if (a == 0) {
            return 0;
        }
        if (n % a != 0) {
            return 0;
        }
        b /= 10;
    }

    return 1;
}

int main() {
    int m, n;

    while (cin >> m >> n) {
        for (int i = m; i <= n; i++) {
            if (isSelfDividing(i) == 1) {
                cout << i << " ";
            }
        }
        cout << endl;
    }
}
```

**解析**

判断自除数既要逐位拆出十进制数字，又要拿**原数 `n`** 去分别对每一位取余，因此函数引入副本 `b` 负责不断右移拆位，始终保留原始参数 `n` 不变。只要遇到某一位为 $0$ 或不能整除 `n`，立刻返回假；全部数位都通过才返回真。

两个判断的先后顺序和被除数都不能写错：先判 `a == 0` 再算 `n % a`，才能在遇到 `10`、`20` 时避免除零崩溃；同时取模必须用原数 `n`，不能偷懒写成 `b % a`——以 `21` 为例，拆到个位 `1` 时 `21 % 1 == 0`，但拆到十位 `2` 时 `b` 已经缩成 `2`，若算 `b % 2` 会得到 $0$ 而把 `21` 错判成自除数。

以样例 $[1, 22]$ 为例，一位数 $1 \sim 9$ 都能整除自身，$10$ 和 $20$ 含 $0$ 被排除，其余两位数中只有 $11, 12, 15, 22$ 全部通过。

> **易错点**：必须先判 `a == 0` 再计算 `n % a`，否则遇到 `10`、`20` 会除零崩溃；取模的被除数必须是原数 `n` 而不是正在右移的副本 `b`。此外函数没有单独拦住 `n == 0`，当 `b = 0` 时循环直接跳过并返回真；题面默认正整数区间不受影响，但在更通用的场景下应先加 `if (n <= 0) return 0;`。

## C

<!-- homework-topic: 字符串解压 -->

> **题目**　**字符串解压**
>
> 输入一个由字母和数字组成的压缩字符串（如"A3B2C1")，将其解压还原为原始字符串（"AAABBC")。题目保证数字为个位数（1-9)
>
> **输入**
>
> 多组测试数据，每组输入一个字符串。
>
> **输出**
>
> 解压后的字符串。
>
> **样例输入**
>
> ```text
> A3B2C1
> A1B2C3
> ```
>
> **样例输出**
>
> ```text
> AAABBC
> ABBCCC
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;

    while (cin >> s) {
        int n = s.size();

        for (int i = 0; i < n - 1; i += 2) {
            for (int j = 0; j < s[i + 1] - '0'; j++) {   // ASCII 编码转换 -'0'；区分 int('3') = 51
                cout << s[i];
            }
        }

        cout << endl;
    }
}
```

**解析**

题目保证了计数一定是一位数（$1 \sim 9$），因此输入串严格按「偶数位放字母、奇数位放次数」两两配对。外层循环以步长 $2$ 扫描，上界设为 `i < n - 1` 保证访问 `s[i + 1]` 永不越界，内层循环则把字母 `s[i]` 连续输出对应次数，最后统一换行。

> **易错点**：最常见的失误是把字符 `'3'` 直接当成数字 $3$ 来控制循环：`'3'` 的 ASCII 码是 $51$，不减 `'0'` 会打印出 51 个字母而不是 3 个。外层步长必须写 `i += 2`；若误写成 `i++`，数字字符会被当成待输出字母，紧随其后的字母又被拿去减去 `'0'` 当作循环次数。上界 `i < n - 1` 也不能写成 `i < n`，否则最后一个字符若被单独访问 `s[i + 1]` 就会越界。

## D

<!-- homework-topic: 矩阵中所有鞍点 -->

> **题目**　**矩阵中所有鞍点**
>
> 在矩阵中，如果一个元素在所在行中最大，同时在所在列中最小，则称该元素为鞍点。请找出矩阵中的所有鞍点。
>
> **输入**
>
> 多组测试数据，每一组输入矩阵阶数N。接下来输入N行N列的矩阵。
>
> **输出**
>
> 输出鞍点的坐标(row, col)和值。如果不存在，输出 "No Saddle Point"。请注意坐标输出顺序一定是按照从左往右，从上往下的顺序输出。
>
> **样例输入**
>
> ```text
> 3 1 2 3 4 5 6 7 8 9
> 2 5 5 6 6
> ```
>
> **样例输出**
>
> ```text
> (0, 2) = 3
> (0, 0) = 5
> (0, 1) = 5
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

bool isColMin(int** a, int n, int i, int j) {
    for (int k = 0; k < n; k++) {
        if (a[i][j] > a[k][j]) {
            return 0;
        }
    }
    return 1;
}

bool isRowMax(int** a, int n, int i, int j) {
    for (int k = 0; k < n; k++) {
        if (a[i][j] < a[i][k]) {
            return 0;
        }
    }
    return 1;
}

int main() {
    int n;

    while (cin >> n) {
        int** a = new int*[n];
        for (int i = 0; i < n; i++) {
            a[i] = new int[n];
        }

        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                cin >> a[i][j];
            }
        }

        bool judge = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (isColMin(a, n, i, j) == 1 && isRowMax(a, n, i, j) == 1) {
                    cout << "(" << i << ", " << j << ") = " << a[i][j] << endl;
                    judge = 1;
                }
            }
        }

        if (judge == 0) {
            cout << "No Saddle Point" << endl;
        }

        for (int i = 0; i < n; i++) {
            delete[] a[i];
        }
        delete[] a;
    }
}
```

**解析**

与 [第五次作业 J](/books/campus-cpp-programming/12-oj-homework-05/#zh-j) 相比，本题要求找出**全部**鞍点并按「从上到下、从左到右」输出。主循环按行优先遍历所有格子 `(i, j)`，每命中一个就立刻按 `(i, j) = 值` 打印，同时用布尔标记 `judge` 记录是否至少找到过一个；全部扫完仍为假才输出 `No Saddle Point`。

| 测试情形 | 矩阵示例 | 鞍点结果 | 说明 |
| --- | --- | --- | --- |
| 唯一鞍点 | 样例 1（$1 \sim 9$ 递增 $3 \times 3$） | `(0, 2) = 3` | 第 0 行最大且第 2 列最小 |
| 同行并列鞍点 | 样例 2（`5 5 / 6 6`） | `(0, 0) = 5`、`(0, 1) = 5` | 严格 `<` / `>` 允许并列极值 |
| 单元素矩阵 | $1 \times 1$ 任意值 | `(0, 0) = 值` | 自身即是行最大也是列最小 |
| 全等矩阵 | $2 \times 2$ 全为 `5` | 4 个坐标全部输出 | 不存在反例，全部通过判定 |

写两个辅助函数时要核对下标变动方向：`isColMin` 固定列 `j` 移动行 `k`，`isRowMax` 固定行 `i` 移动列 `k`。

> **易错点**：比较一律用严格的 `>` 与 `<` 寻找反例，一旦误加上等号，元素和自己比较就会自我否决；每组结束前要先逐行 `delete[] a[i]`、再 `delete[] a`，反过来释放会留下未回收的行内存。由于按行优先枚举并逐个打印，输出顺序自然是题意要求的从左往右、从上往下，不需要额外排序；整体复杂度 $O(n^3)$。

## E

<!-- homework-topic: 亲密字符串 -->

> **题目**　**亲密字符串**
>
> 判断两个字符串A和B是否可以通过仅交换A中的两个字符使得A等于B。如果A和B本就相等需要有重复字符才算亲密字符串。
>
> **输入**
>
> 判断两个字符串A和B是否可以通过仅交换A中的两个字符使得A等于B。如果A和B本就相等需要有重复字符才算亲密字符串。
>
> **输出**
>
> 如果可以输出"True"，否则输出"False"。
>
> **样例输入**
>
> ```text
> ab ab
> aa aa
> abcd badc
> abcd abcd
> abcb abcb
> ```
>
> **样例输出**
>
> ```text
> False
> True
> False
> False
> True
> ```

**解答**

```cpp
#include <iostream>
#include <string>
using namespace std;

void swap(char& ch1, char& ch2) {
    char temp;
    temp = ch1;
    ch1 = ch2;
    ch2 = temp;
}

bool is(string s1, string s2) {
    int n = s1.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            swap(s1[i], s1[j]);
            if (s1 == s2) {
                return 1;
            }
            swap(s1[i], s1[j]);   // 只允许交换 1 次，故若上一步 s1 != s2，需要恢复原状
        }
    }
    return 0;
}

bool repeat(string s) {
    for (int i = 0; i < s.size(); i++) {
        for (int j = i + 1; j < s.size(); j++) {
            if (s[i] == s[j]) {
                return 1;
            }
        }
    }
    return 0;
}

int main() {
    string s1, s2;

    while (cin >> s1 >> s2) {
        if (s1 == s2) {
            if (repeat(s1) == 1) {
                cout << "True" << endl;
            } else {
                cout << "False" << endl;
            }
        } else {
            if (is(s1, s2) == 1) {
                cout << "True" << endl;
            } else {
                cout << "False" << endl;
            }
        }
    }
}
```

**解析**

题目要求「**必须且只能**交换一次不同位置的两个字符」，因此主函数把输入分成两大分支：两串原本就相等时，只有存在任意一对相同字符（不必相邻，例如 `abcb`）才能通过互换它们保持不变，交给 `repeat` 判定；两串不等时，交给 `is` 枚举所有 `i < j` 试换一次，看能否恰好变成 `s2`。

![亲密字符串：枚举单次交换为何必须「换完即恢复」](/images/cpp-oj11/oj14-e-buddy-swap.webp)

`is` 函数里最核心的一句是每次比较失败后的第二次 `swap(s1[i], s1[j])`。若漏写这一句恢复原状，后续枚举会在已被改动的字符串上叠加交换，相当于允许换多次，会把 `abc` 与 `cab`（至少要换两次）错判成 `True`。同时自定义的 `swap` 必须用引用传参 `char&`，写成值传递会让交换完全失效。

如果两串长度不同，单次交换不改变长度，`s1 == s2` 恒为假，自然返回 `False`；单字符相等串（如 `a a`）凑不出两个不同下标，`repeat` 也正确返回 `False`。当前枚举做法最坏时间 $O(n^3)$，对短串足够；如果字符串很长，可以只扫一遍记录两串字符不同的下标——恰好有 2 处不同且交叉相等才为 `True`，时间可降到 $O(n)$。

> **易错点**：两串相等时必须检查「存在重复字符」——`aa aa` 返回 `True`，而 `ab ab` 虽然相等却没有一对不同位置的相同字符可换，只能返回 `False`。`is` 中的第二次 `swap` 负责恢复现场，漏掉它会把多次交换叠加后的结果当成一次交换；自定义 `swap` 的形参若漏写 `&`，交换只在函数内生效，调用方的 `s1` 不会改变。

## F

<!-- homework-topic: 中心索引 -->

> **题目**　**中心索引**
>
> 寻找数组的一个中心索引，使得该索引左侧所有元素之和等于右侧所有元素之和。如果不存在，输出-1。如果存在多个，输出最左边的一个。
>
> **输入**
>
> 多组测试数据，每一组先输入N，然后接着输入N个整数表示数组。
>
> **输出**
>
> 输出中心索引 (数组下标)
>
> **样例输入**
>
> ```text
> 6 1 7 3 6 5 6
> 3 1 2 3
> 6 -1 3 0 0 0 2
> ```
>
> **样例输出**
>
> ```text
> 3
> -1
> 2
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int sum(int* a, int i, int j) {      // int 都改为 long long 才 AC
    int s = 0;
    for (int k = i; k < j + 1; k++) {
        s += a[k];
    }
    return s;
}

int main() {
    int n;

    while (cin >> n) {
        int* a = new int[n];
        for (int i = 0; i < n; i++) {
            cin >> a[i];
        }

        bool is = 0;
        for (int k = 1; k < n - 1; k++) {
            if (sum(a, 0, k - 1) == sum(a, k + 1, n - 1)) {
                cout << k << endl;
                is = 1;
                break;
            }
        }

        if (is == 0) {
            cout << -1 << endl;
        }

        delete[] a;
    }
}

/*
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;

    while (cin >> n) {
        vector<int> a(n);
        long long total_sum = 0;

        // 第一遍遍历：读取数据并计算总和
        for (int i = 0; i < n; i++) {
            cin >> a[i];
            total_sum += a[i];
        }

        long long left_sum = 0;
        int center_index = -1;
        bool found = false;

        // 第二遍遍历：寻找中心索引
        for (int i = 0; i < n; i++) {
            // 右侧和 = 总和 - 左侧和 - 当前元素
            long long right_sum = total_sum - left_sum - a[i];

            if (left_sum == right_sum) {
                center_index = i;
                found = true;
                break; // 找到最左边的一个就立刻退出
            }

            // 当前元素加入左侧和，为下一次循环做准备
            left_sum += a[i];
        }

        if (found) {
            cout << center_index << endl;
        } else {
            cout << -1 << endl;
        }
    }

    return 0;
}
*/
```

**解析**

中心索引 `k` 的左右两侧都不包含 `a[k]` 本身。主程序从左往右枚举候选下标，每次调用区间求和函数分别计算 `[0, k - 1]` 与 `[k + 1, n - 1]`，遇到第一个相等位置就打印并立刻 `break`（保证输出最左解）。下方注释版则先扫一遍求数组总和 `total_sum`，再边走边累加 `left_sum`，用 `total_sum - left_sum - a[i]` 立即算出右侧和，把时间从 $O(n^2)$ 压到 $O(n)$。

![中心索引：左右区间切分、O(n) 前缀滑动与首尾边界](/images/cpp-oj11/oj14-f-pivot-index.webp)

> **易错点**：主程序有两处局限需要注意。第一，循环范围写成 `k = 1; k < n - 1`，跳过了下标 $0$ 与 $n - 1$；对于 `[0, 1, -1]`（下标 $0$ 左侧为空、右侧和为 $0$）或单元素数组，按定义存在中心索引，主程序却会输出 `-1`，而下方注释版从 $0$ 扫到 $n - 1$ 可以完整覆盖首尾。第二，求和变量用 `int` 在大数据下会溢出，如原代码注释所提醒，提交时应改为 `long long`。另外 `sum(a, i, j)` 计算的是闭区间（包含右端点 `j`），调用时右端要分别传 `k - 1` 和 `n - 1`。

> **理解关键**：左右和都不含 `a[k]` 自身，因此右侧和等于「总和 − 左侧和 − 当前元素」；先求一次总和再滑动维护 `left_sum`，每个下标只需 $O(1)$ 判断，且从左到右扫描并在首次命中时 `break`，天然满足「输出最左边的一个」。

## 总结

- 字符处理先明确编码与读法：数字字符转数值要减 `'0'`，带步长配对扫描先核对下标上界 `i < n - 1`。
- 模拟与枚举题的三大防线：多组状态变量放在循环内清零、回溯试探后及时恢复现场、只取最左/首个解时及时 `break`。
- 区间求和如果需要在每个位置反复计算左右之和，先求全局总和再配合前缀和滑动，能直接把 $O(n^2)$ 优化到 $O(n)$，同时不易遗漏首尾边界。

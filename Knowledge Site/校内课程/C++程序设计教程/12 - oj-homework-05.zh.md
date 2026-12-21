---
slug: "12-oj-homework-05"
title: "第五次作业（数组、动态存储与矩阵）"
summary: "数组排序与归并、动态存储、矩阵与鞍点。"
updatedAt: "2026-12-21"
content_type: "reference"
group: "homework"
displayNumber: "07"
sources:
  - kind: article
    title: "本组作业原件"
    url: "https://drive.google.com/drive/folders/1KkKRH6uBEC-yIzV04jIfNRK5ctMOstri"
---

A–J 共 10 题。

## A

<!-- homework-topic: 数组降序排序并输出元素及其原下标 -->

> **题目**　**数组降序排序并输出元素及其原下标**
>
> 将一组数据从大到小排列后输出，并显示每个元素及其在原数组中的下标。
>
> **输入**
>
> 多组测试输入，每组先输入整数n（n≤20，表示数组元素个数），然后输入n个数组元素。
>
> **输出**
>
> 每行输出对应组的元素及其在原数组中的下标。其格式为元素1（空格）下标（空格）（空格）元素2（空格）下标（空格）....最后是一个换行符，不要有空格。
>
> **样例输入**
>
> ```text
> 10 9 5 74 12 34 95 81 20 7 42
> 3 2 8 5
> ```
>
> **样例输出**
>
> ```text
> 95 5  81 6  74 2  42 9  34 4  20 7  12 3  9 0  7 8  5 1
> 8 1  5 2  2 0
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

void swap(int& a, int& b) {
    int temp;
    temp = a;           // 出错：写了 a = temp
    a = b;
    b = temp;
}

int main() {
    int n;

    while (cin >> n) {
        int arr[20];
        int index[20];

        for (int i = 0; i < n; i++) {
            cin >> arr[i];
            index[i] = i;
        }

        for (int i = 0; i < n; i++) {       // 优化：i < n - 1，因为 i = n - 1 时内层循环不会执行
            for (int j = i + 1; j < n; j++) {
                if (arr[i] < arr[j]) {
                    swap(arr[i], arr[j]);
                    swap(index[i], index[j]);
                }
            }
        }

        for (int i = 0; i < n; i++) {
            cout << arr[i] << " " << index[i] << "  ";
        }
        cout << endl;
    }
}
```

**解析**

如果排完序再拿数值回原数组查找下标，遇到重复元素就会永远撞到第一个出现的位置。程序用平行数组 `index` 在读入时记下初始编号，排序过程中每次交换 `arr[i]` 与 `arr[j]`，立刻同步交换对应的 `index[i]` 与 `index[j]`，让原下标始终跟着数值走。

![同步交换：让原下标跟着数值一起移动](/images/cpp-oj11/oj12-a-parallel-sort.webp)

双层循环采用简单交换排序，每轮把后缀中的最大值换到位置 `i`，时间复杂度 $O(n^2)$。注意这种跨距交换不是稳定排序：上图中两个相等的 $1$，原本在下标 $1$ 和 $3$，排序后次序倒成了 $3$ 在前、$1$ 在后。如果题目要求相等元素按原下标升序排列，需要把比较条件扩充为「值大优先，值相等时原下标小优先」。

> **注意**：原题要求行末不要有空格，而这段输出循环会在最后一对元素后面仍然打印两个空格。在严格判空的评测环境中，应改为仅在相邻两对之间输出分隔空格。另外数组长度写死为 20，依赖输入满足 $n \le 20$。

## B

<!-- homework-topic: 合并两个升序数组 -->

> **题目**　**合并两个升序数组**
>
> 把两个升序排列的整型数组合并为一个升序数组，并设计高效算法
>
> **输入**
>
> 第一行输入测试组数N。每组分两行输入数组A和B，每行先给出数组大小，再给出对应元素；两个数组的大小均不超过10
>
> **输出**
>
> 每组输出一行，先输出合并数组的大小，再依次输出合并后的升序元素，元素之间用空格分隔。
>
> **样例输入**
>
> ```text
> 2
> 4 1 2 5 7
> 8 3 4 8 9 10 11 12 13
> 6 1 3 5 7 9 11
> 9 2 4 6 8 10 12 14 16 18
> ```
>
> **样例输出**
>
> ```text
> 12 1 2 3 4 5 7 8 9 10 11 12 13
> 15 1 2 3 4 5 6 7 8 9 10 11 12 14 16 18
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

void swap(int& a, int& b) {
    int temp;
    temp = a;
    a = b;
    b = temp;
}

int main() {
    int n;
    cin >> n;

    while (n--) {
        int a[10], b[10], c[20];

        int m;
        cin >> m;
        for (int i = 0; i < m; i++) {
            cin >> a[i];
        }

        int n;
        cin >> n;
        for (int i = 0; i < n; i++) {
            cin >> b[i];
        }

        for (int i = 0; i < m; i++) {
            c[i] = a[i];
        }
        for (int i = 0; i < n; i++) {
            c[m + i] = b[i];
        }

        for (int i = 0; i < m + n - 1; i++) {
            for (int j = i + 1; j < m + n; j++) {
                if (c[i] > c[j]) {
                    swap(c[i], c[j]);
                }
            }
        }

        cout << m + n << " ";
        for (int i = 0; i < m + n; i++) {
            cout << c[i] << " ";
        }
        cout << endl;
    }
}

/*
双指针法（思想）

#include <iostream>
using namespace std;

int main() {
    int N;
    cin >> N;

    while (N--) {
        int m, n;
        int A[10], B[10], C[20];

        cin >> m;
        for (int i = 0; i < m; i++) {
            cin >> A[i];
        }

        cin >> n;
        for (int i = 0; i < n; i++) {
            cin >> B[i];
        }

        int i = 0, j = 0, k = 0;

        while (i < m && j < n) {
            if (A[i] <= B[j]) {
                C[k] = A[i];
                i++;
            } else {
                C[k] = B[j];
                j++;
            }
            k++;
        }

        while (i < m) {
            C[k++] = A[i++];
        }

        while (j < n) {
            C[k++] = B[j++];
        }

        cout << m + n;
        for (int t = 0; t < m + n; t++) {
            cout << " " << C[t];
        }
        cout << endl;
    }

    return 0;
}
*/
```

**解析**

主程序走的是最朴素的路线：把两段数组依次拷进 `c` 之后，对整个数组做一趟 $O((m+n)^2)$ 的交换排序。结果虽然正确，却完全浪费了「`a` 和 `b` 各自已经升序」这一条件。

代码下方注释里的双指针归并法才是题目想考察的高效算法：用 `i` 和 `j` 分别盯着两段当前最小的未处理元素，每轮挑较小的放进 `C[k]` 并推进对应游标，任一段扫完后把另一段剩余元素直接接在末尾，总复杂度降到线性的 $O(m + n)$。

![合并两个升序数组：拼接重排 vs 双指针归并](/images/cpp-oj11/oj12-b-merge-arrays.webp)

阅读主程序时要留意两处细节。一是变量遮蔽：外层 `n` 表示测试组数，`while` 循环体内又声明了一个同名 `int n` 表示数组 `b` 的长度。因为循环条件在进入循环体前求值，运行结果没出错，但可读性很差，平时应区分命名。二是行末空格：主程序在每个元素后都输出空格，末尾会多出一个空格；注释版改为在每个元素前输出空格，与样例格式完全贴合。

## C

<!-- homework-topic: 用指针数组输出星期英文 -->

> **题目**　**用指针数组输出星期英文**
>
> 输入一个表示星期几的数，输出相应的英文单词，要求使用指针数组实现。
>
> **输入**
>
> 测试数据分多行，每行输入一个整数,
>
> **输出**
>
> 每行输出对应的英文星期；若输入数字不在1～7范围内，则输出`input error!`
>
> **必须使用的关键字**
>
> `*`
>
> **样例输入**
>
> ```text
> 1
> 3
> 8
> ```
>
> **样例输出**
>
> ```text
> monday
> wednesday
> input error!
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    const char* week[7] = {
        "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"
    };    // const 指针只能读取字符，不能修改字符
    int n;

    while (cin >> n) {
        if (n > 7 || n < 1) {
            cout << "input error!" << endl;
        } else {
            cout << week[n - 1] << endl;
        }
    }
}
```

**解析**

7 个英文单词长度不一且内容固定，与其开二维字符数组浪费填充空间，不如声明指针数组 `const char* week[7]`，只保存 7 个字符串字面量的首地址。

![指针数组 const char* week 的内存布局](/images/cpp-oj11/oj12-c-pointer-array.webp)

读入数字 `n` 后先拦住非法范围（小于 $1$ 或大于 $7$），合法时把 1 基编号换算成 0 基下标 `n - 1`。`cout` 遇到 `const char*` 时不会打印地址值，而是从该地址起连续输出字符直到遇到结束符 `'\0'`。

注意区分两种 `const` 修饰：这里 `const char*` 表示**指向常量的指针**，不允许通过指针改写只读区里的字符，符合 C++ 对字符串字面量的安全要求；而 `char* const` 才是指针本身不能改指向。判断越界时别把 `n < 1` 误写成 `n < 0`（否则输入 $0$ 会越界访问 `week[-1]`），也别漏掉 `n - 1` 偏移。

## D

<!-- homework-topic: n 阶矩阵的生成、副对角线和与去外层 -->

> **题目**　**n 阶矩阵的生成、副对角线和与去外层**
>
> 生成指定形式的n阶矩阵：主对角线及其上方元素为1，主对角线下方元素依次递增；计算副对角线元素之和；删除最外层元素后输出新的n-2阶矩阵。
>
> **输入**
>
> 多组测试， 每行输入一个矩阵阶数n。
>
> **输出**
>
> 依次输出n阶矩阵、副对角线元素之和和新的n-2阶矩阵，格式参见样例。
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
> 1 1 1 1 1
> 2 1 1 1 1
> 3 2 1 1 1
> 4 3 2 1 1
> 5 4 3 2 1
> 11
> 1 1 1
> 2 1 1
> 3 2 1
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int n;

    while (cin >> n) {
        int** arr = new int*[n];       // 动态储存
        for (int i = 0; i < n; i++) {
            arr[i] = new int[n];
        }

        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (j >= i) {
                    arr[i][j] = 1;
                } else {
                    arr[i][j] = i - j + 1;    // 加 1
                }
            }
        }

        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                cout << arr[i][j] << " ";
            }
            cout << endl;
        }

        int sum = 0;
        for (int i = 0; i < n; i++) {
            sum += arr[i][n - 1 - i];
        }
        cout << sum << endl;

        for (int i = 1; i < n - 1; i++) {
            for (int j = 1; j < n - 1; j++) {
                cout << arr[i][j] << " ";
            }
            cout << endl;
        }

        for (int i = 0; i < n; i++) {
            delete[] arr[i];
        }
        delete[] arr;
    }
}
```

**解析**

三个输出都基于同一张 $n \times n$ 矩阵，阶数 $n$ 在运行时才确定，因此程序先按两级动态分配建立 `int** arr`，生成矩阵后复用它完成求和与裁边。

![n 阶矩阵分区规则与动态二维数组结构（n = 5）](/images/cpp-oj11/oj12-d-matrix-regions.webp)

填数规律由行列下标之差决定：主对角线及其上方满足 `j >= i`，一律填 $1$；主对角线下方满足 `j < i`，离主对角线越远数值越大，为 `i - j + 1`（漏写 `+ 1` 会让紧邻对角线下方的元素错成 $0$）。

副对角线上的每个格子都满足 `i + j == n - 1`，只需一层循环按行累加 `arr[i][n - 1 - i]` 即可。去外层则把行列范围同时收缩为 `1` 到 `n - 2`；当 $n = 1$ 或 $2$ 时循环条件自然不成立，不会输出空子矩阵。每组结束前必须反序释放内存：先逐行 `delete[] arr[i]`，最后再 `delete[] arr`，只删外层指针数组会造成整张矩阵的数据内存泄漏。

## E

<!-- homework-topic: 求数组最小元素及其下标 -->

> **题目**　**求数组最小元素及其下标**
>
> 设计函数求整型数组的最小元素及其下标，在主函数中输入数组、调用函数并输出结果。若最小值重复出现，返回第一次出现的位置。
>
> **输入**
>
> 可连续输入多组数据。每组先输入数组大小n（n≥1），然后输入n个整数。
>
> **输出**
>
> 每组输出一行，依次输出最小元素值及其下标。
>
> **样例输入**
>
> ```text
> 5
> 1 2 3 5 6
> 3
> 1 -1 9
> ```
>
> **样例输出**
>
> ```text
> 1 0
> -1 1
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

void search(int a[], int n, int& min, int& index) {
    min = a[0];
    index = 0;
    for (int i = 1; i < n; i++) {
        if (a[i] < min) {
            min = a[i];
            index = i;
        }
    }
}

int main() {
    int n;
    int* a = new int[n];

    while (cin >> n) {
        for (int i = 0; i < n; i++) {
            cin >> a[i];
        }

        int min, index;
        search(a, n, min, index);
        cout << min << " " << index << endl;

        delete[] a;
    }
}
```

**解析**

函数需要同时带回「最小值」和「下标」两个结果，因此用引用参数 `min` 与 `index` 传出。遍历前先用首元素 `a[0]` 初始化，随后从下标 $1$ 扫到 $n - 1$，且只在严格小于（`a[i] < min`）时更新。

坚持用严格 `<` 是保留首次出现位置的关键：例如输入 `3 1 4 1 5`，扫到下标 $1$ 时 `min` 更新为 $1$、`index` 为 $1$；后面再遇到下标 $3$ 的 $1$ 时不触发更新，结果保持 `1 1`。若误写成 `<=`，输出就会变成最后一次出现的位置 `1 3`。

> **注意**：这段主函数的动态内存生命周期有两处严重错误，均属于未定义行为。第一，`new int[n]` 写在了 `cin >> n` 之前，此时 `n` 尚未初始化，分配出的堆空间长度是随机垃圾值，读入数据时极易越界；第二，`delete[] a` 位于 `while` 循环体内部，第一组结束后 `a` 就成了悬空指针，第二组既会向已释放内存写入，又会对同一地址二次释放。正确做法是把 `int* a = new int[n]` 放进 `while` 循环内，做到每组现分配、组末释放（或改用 `vector<int>`）。

## F

<!-- homework-topic: 有序数组插入并挤出最大数 -->

> **题目**　**有序数组插入并挤出最大数**
>
> 假设有从小到大排列的一组数据存放在一个数组中，在主函数中从键盘输入一个在该数组的最小值和最大值之间的数，并调用一个函数把输入的数据插入原有的数组中，保持从小到大的顺序，并把最大数挤出，然后在主函数中输出改变后的数组。
>
> **输入**
>
> 第一行输入原数组长度N；第二行输入N个升序整数；第三行输入待插入整数X。
>
> **输出**
>
> 输出插入后的升序数组，每个元素之间用空格分隔。
>
> **样例输入**
>
> ```text
> 5
> 10 20 30 40 50
> 25
> ```
>
> **样例输出**
>
> ```text
> 10 20 25 30 40
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

void insert(int a[], int n, int k) {
    int i;
    for (i = 0; i < n; i++) {
        if (a[i] >= k) {
            break;
        }
    }

    for (int j = n - 1; j > i; j--) {    // 去掉最后一位，j - 1 包括 i
        a[j] = a[j - 1];
    }

    if (i < n) {
        a[i] = k;
    }
}

int main() {
    int n, k;
    cin >> n;

    int* a = new int[n];
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }

    cin >> k;
    insert(a, n, k);

    for (int i = 0; i < n; i++) {
        cout << a[i] << " ";
    }
    cout << endl;
}
```

**解析**

数组已升序且总长度固定为 $n$。插入 `k` 的过程分三步：先从左往右找到第一个不小于 `k` 的位置 `i`；再把 `[i, n - 2]` 这一段整体右移一格，顺势覆盖掉原本位于最右端的最大值 `a[n - 1]`；最后把 `k` 写入空出的 `a[i]`。

![有序数组插入并挤出最大数：为何必须倒序右移](/images/cpp-oj11/oj12-f-array-shift.webp)

右移循环的方向是最容易写反的地方：必须从尾部 `n - 1` 往左倒着搬运，先把 `a[n - 2]` 放进 `a[n - 1]`，依次腾位直到 `i`；一旦顺着从左往右赋值，`a[i]` 会连环盖掉后面尚未搬走的元素，整段变成同一个数。

边界情况也都覆盖得比较干净：插入比所有数都小的元素时 `i = 0`，全体右移挤掉最大值；插入已存在的相等值时因判断用的是 `>=`，仍保持非降序；若 `k` 大于全部元素，`i` 会走到 `n`，移位和写入都被跳过，数组不变。整体时间 $O(n)$、额外空间 $O(1)$；规范起见，主函数结束前应补上 `delete[] a`。

## G

<!-- homework-topic: 动态数组随机数赋值与逆置 -->

> **题目**　**动态数组随机数赋值与逆置**
>
> 编写程序，按照指定长度生成动态数组，用随机数对数组元素进行赋值，然后逆置该数组元素。例如,数组A的初值为{6,3,7,8,2}，逆置后的值为{2,8,7,3,6}。
>
> 要求：输出逆置前后的数组元素序列。
>
> 提示：为保证输出的可复现，随机数公式为：$r_k=(25173\times r_{k-1}+13849)\bmod 65536$，最开始初始值取0，之后下一组测试数据也要根据之前的r，不符合要求继续往后算。
>
> 注意：测试数据有多组输入
>
> **输入**
>
> 输入一个整数N（1≤N≤7），表示数组长度。
>
> **输出**
>
> 第一行输出随机生成的数组；第二行输出逆置后的数组。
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
> 19 24 16 45 74
> 74 45 16 24 19
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int n;
    int r = 0;           // 题目要求下一组测试数据的随机数接着上一组继续生成，不能每次重新从 0 开始

    while (cin >> n) {
        int a[7];
        for (int i = 0; i < n; i++) {
            r = (25173 * r + 13849) % 65536;
            a[i] = r;
            cout << a[i] << " ";
        }
        cout << endl;

        int b[7];
        for (int i = 0; i < n; i++) {
            b[i] = a[n - i - 1];
            cout << b[i] << " ";
        }
        cout << endl;
    }
}

/*
#include <iostream>
using namespace std;

int main() {
    int n;
    long long r = 0;

    while (cin >> n) {
        int a[7];

        for (int i = 0; i < n; i++) {
            int num;
            while (true) {
                r = (25173 * r + 13849) % 65536;
                num = r % 100;
                if (num >= 10 && num <= 99) {
                    break;
                }
            }
            a[i] = num;

            cout << a[i];
            if (i != n - 1) {
                cout << " ";
            }
        }
        cout << endl;

        for (int i = n - 1; i >= 0; i--) {
            cout << a[i];
            if (i != 0) {
                cout << " ";
            }
        }
        cout << endl;
    }

    return 0;
}
*/
```

**解析**

数组逆置的下标对应非常直接：下标从 $0$ 开始、长度为 $n$ 时，新数组位置 `i` 对应原数组对称位置 `n - 1 - i`（例如 $n = 5$ 时 $0 \leftrightarrow 4$、$1 \leftrightarrow 3$、$2$ 不动）。随机状态 `r` 放在 `while` 外面，确保多组输入顺着上一组继续生成。

> **注意**：这段主程序与样例输出并不一致，原因在于题面提示中说「不符合要求继续往后算」，却漏写了筛选范围。按原状态 $r_0 = 0$ 连续递推实测，不同取法得到的前 5 项如下：

| 取值方式 | 前五项 | 说明 |
| --- | --- | --- |
| 主程序直接存入每次 `r` | `13849 48742 31223 17180 13925` | 未做范围筛选 |
| 仅接收落在 $10 \sim 99$ 的 `r` | `19 24 16 45 74` | 与原题样例完全一致 |
| 注释版取 `r % 100` 判两位数 | `49 42 23 80 25` | 对末两位取模，与样例不同 |

可见原题评测实际筛的是「状态 `r` 本身处于两位整数 $10 \sim 99$」（和第三次作业 C 题二级难度一致），被丢弃的状态仍要参与下一步递推。另外题目要求使用动态数组，而主程序用了定长 `a[7]`、`b[7]`，并且行末会多输出一个空格。

## H

<!-- homework-topic: Fibonacci 数列前 n 项中的素数 -->

> **题目**　**Fibonacci 数列前 n 项中的素数**
>
> 编写程序，根据输入数据n，计算Fibonacci数列的前n项存储在数组中（数组需为动态数组），找出数组中的素数，并输出。程序利用函数fibonacci计算Fibonacci数列的前n项，利用函数isPrime判断一个数是否是素数。
>
> **输入**
>
> 输入一个整数n（1≤n≤50），表示需要计算的Fibonacci数列项数。有多组输入
>
> **输出**
>
> 输出前n项中所有素数，数字之间用空格分隔
>
> **样例输入**
>
> ```text
> 24
> ```
>
> **样例输出**
>
> ```text
> 2 3 5 13 89 233 1597 28657
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

bool isprime(int n) {
    if (n < 2) {
        return 0;
    }
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) {
            return 0;
        }
    }
    return 1;
}

int main() {
    int n;

    while (cin >> n) {
        int* a = new int[n];
        a[0] = 1;
        a[1] = 1;

        for (int i = 2; i < n; i++) {
            a[i] = a[i - 1] + a[i - 2];
        }

        for (int i = 0; i < n; i++) {
            if (isprime(a[i]) == 1) {
                cout << a[i] << " ";
            }
        }
        cout << endl;
    }
}
```

**解析**

程序先生成前 $n$ 项 Fibonacci 数列（从 `1, 1, 2, 3, 5, 8, ...` 起递推）并存入动态数组 `a`，再遍历数组调用 `isprime` 逐个筛选素数输出。因为数列开头有两个 $1$，`isprime` 必须先排除 `n < 2`，再试除到 $\sqrt{n}$。

对照题目要求和数据范围（$1 \le n \le 50$），这段代码存在四处需要注意的隐患：

1. **小规模越界**：当 $n = 1$ 时只分配了 1 个元素，随后直接写 `a[1] = 1` 会越界；应在赋值前判断 `n >= 1` 和 `n >= 2`。
2. **32 位整型溢出**：Fibonacci 第 47 项（`a[46] = 2971215073`）就已超过 `int` 最大值，而题目允许 $n \le 50$（第 50 项超过 $1.25 \times 10^{10}$），应把数组与 `isprime` 参数改为 `long long`，并将试除条件改为 `i <= n / i`。
3. **内存泄漏**：每组循环内 `new int[n]` 之后未执行 `delete[] a`。
4. **函数接口偏差**：题面要求定义 `fibonacci` 和 `isPrime`，原代码只写了小写的 `isprime` 且把数列生成直接放进了主函数。

## I

<!-- homework-topic: 统计两个 3×4 矩阵对应位置相等的元素个数 -->

> **题目**　**统计两个 3×4 矩阵对应位置相等的元素个数**
>
> 输入两个3行4列的二维数组，统计对应位置上数值相等的元素个数。
>
> **输入**
>
> 前3行输入第一个3×4数组，后3行输入第二个3×4数组，每行4个整数。
>
> **输出**
>
> 输出一个整数，表示两个数组对应位置相等的元素个数。
>
> **样例输入**
>
> ```text
> 1 2 3 4
> 5 6 7 8
> 9 10 11 12
> 1 2 0 4
> 5 0 7 0
> 9 0 12 13
> ```
>
> **样例输出**
>
> ```text
> 6
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

int main() {
    int a[3][4];
    int b[3][4];

    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 4; j++) {
            cin >> a[i][j];
        }
    }

    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 4; j++) {
            cin >> b[i][j];
        }
    }

    int count = 0;
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 4; j++) {
            if (a[i][j] == b[i][j]) {
                count++;
            }
        }
    }

    cout << count << endl;
}
```

**解析**

两张 3 行 4 列的矩阵都按「先行后列」读入，再用同一对坐标 `(i, j)` 逐格比对，相等则计数加一。关键在于两次读入和一次比较的行列上界（外层 3 行、内层 4 列）必须保持完全一致，不能把行列顺序写颠倒，也不要误写成转置位置 `a[i][j] == b[j][i]`。

所有 12 个元素全等时输出 $12$，全不等时输出 $0$；仅当行列下标完全相同时才算对应位置，交叉位置数值相同不计入。程序只处理单组输入；若想省空间，也可以在读入第二张矩阵时当场与 `a[i][j]` 比较，无需开数组 `b`。

## J

<!-- homework-topic: n 阶矩阵的鞍点 -->

> **题目**　**n 阶矩阵的鞍点**
>
> 矩阵鞍点是指某元素在所在行中最大、在所在列中最小。输入n阶矩阵，输出第一个鞍点的位置；若不存在则输出“没有鞍点”。行列下标均从0开始。
>
> **输入**
>
> 第一行输入矩阵阶数n（1≤n≤100），接下来n行每行输入n个整数。有多组输入
>
> **输出**
>
> 若存在鞍点，输出其行号和列号；否则输出“没有鞍点”。
>
> **样例输入**
>
> ```text
> 3
> 1 2 3
> 4 5 4
> 7 8 9
> ```
>
> **样例输出**
>
> ```text
> 0 2
> ```

**解答**

```cpp
#include <iostream>
using namespace std;

bool is_row_max(int** a, int k, int m, int n) {
    int j;
    for (j = 0; j < k; j++) {
        if (a[m][n] < a[m][j]) {      // 注意不要加 =
            return 0;
        }
    }
    return 1;
}

bool is_col_min(int** a, int k, int m, int n) {
    int i;
    for (i = 0; i < k; i++) {
        if (a[m][n] > a[i][n]) {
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

        int count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (is_row_max(a, n, i, j) == 1 && is_col_min(a, n, i, j) == 1) {
                    cout << i << " " << j << endl;
                    count++;
                }
            }
        }

        if (count == 0) {
            cout << "没有鞍点" << endl;
        }

        for (int i = 0; i < n; i++) {
            delete[] a[i];
        }
        delete[] a;
    }
}

/*
#include <iostream>
using namespace std;

bool is_row_max(int a[][100], int k, int m, int n) {
    for (int j = 0; j < k; j++) {
        if (a[m][n] < a[m][j]) {
            return 0;
        }
    }
    return 1;
}

bool is_col_min(int a[][100], int k, int m, int n) {
    for (int i = 0; i < k; i++) {
        if (a[m][n] > a[i][n]) {
            return 0;
        }
    }
    return 1;
}

int main() {
    int n;

    while (cin >> n) {
        int a[100][100];

        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                cin >> a[i][j];
            }
        }

        int count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (is_row_max(a, n, i, j) == 1 &&
                    is_col_min(a, n, i, j) == 1) {
                    cout << i << " " << j << endl;
                    count++;
                    break;
                }
            }
            if (count > 0) {
                break;
            }
        }

        if (count == 0) {
            cout << "没有鞍点" << endl;
        }
    }

    return 0;
}
*/
```

**解析**

程序把鞍点的两个条件拆成 `is_row_max` 和 `is_col_min` 两个反证式检查函数：只要同行里存在更大的数，或者同列里存在更小的数，就立刻否决并返回假；整行整列扫完都没找到反例，说明该位置正是鞍点。

![矩阵鞍点：所在行最大 ∩ 所在列最小](/images/cpp-oj11/oj12-j-saddle-point.webp)

两个函数内部都必须使用严格不等号 `<` 和 `>`。原因很简单：循环从 `0` 扫到 `k - 1` 时一定会经过当前元素自身，一旦加上等号，元素和自己比较就会触发否决，导致任何矩阵都找不到鞍点。同理，严格比较也允许同一行或同一列出现并列极值。

> **注意**：题面要求只输出「第一个」鞍点，而主程序找到后没有跳出循环，遇到全 1 矩阵会把全部 9 个坐标都打印出来。代码末尾的注释版本在首次命中后同时跳出了内外两层循环，更贴合题意。另外逐格扫描的时间复杂度为 $O(n^3)$，若先各扫一遍预存每行最大值与每列最小值，即可降到 $O(n^2)$。

## 方法小结

- 需要追踪元素原位置时，用同步数组或结构体把值与下标绑在一起移动，不要排完序再回原数组按值查找。
- 数组移位插入时先画清覆写方向：向后腾位必须从右向左倒序拷贝；两段有序数组合并优先用双指针线性归并。
- 动态内存遵循「先读入大小 → 循环内分配 → 组末反序释放」的生命周期，二维动态数组务必先逐行 `delete[]` 再释放外层指针数组。
- 矩阵类题目先建立下标几何关系（主对角线 $i = j$、副对角线 $i + j = n - 1$），并在判定函数里特别留心自身比较带来的等号边界。

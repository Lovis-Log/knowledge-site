---
slug: "02-elimination"
title: "Elimination: From Equations to an Upper Triangular Matrix"
summary: "Elimination is what every software package actually runs: use pivots to clear the entries below, then back-substitute. Written in matrix form, it produces E and U and a test for invertibility."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "linear-algebra"
  - "elimination"
  - "pivot"
  - "matrix-factorization"
sources:
  - kind: "video"
    title: "Lecture 2: Elimination with Matrices"
    url: "https://www.youtube.com/watch?v=QVKj3LADCnA"
    author: "Gilbert Strang, MIT OpenCourseWare"
    publishedAt: "2009-05-07"
---

## What this lecture does

The previous lecture gave three ways to see a system but no general method to solve one. This lecture supplies **elimination**, the algorithm every numerical package uses instead of determinants. The goal is to turn $A$ into an upper triangular matrix $U$, then solve from the bottom up.

The process has two halves:

1. Forward elimination: use each pivot to clear the entries below it, producing $U$.
2. Back substitution: start at the last equation and work upward.

It also answers a second question: **when does elimination fail?**

## Timeline

| Time | Topic |
| --- | --- |
| 0:44 | Elimination as the method |
| 4:01 | What the multiplier is |
| 7:38 | Wiping out the $(3,2)$ entry |
| 14:40 | Carrying the right-hand side through elimination |
| 20:50 | Writing row operations as matrices |
| 21:55 | Row operations only |
| 30:26 | The elimination matrix $E$ |
| 36:58 | Permutation matrices |
| 44:31 | An example of computing an inverse |

## A $3\times 3$ example

$$
\begin{bmatrix}
1 & 2 & 1\\
3 & 8 & 1\\
0 & 4 & 1
\end{bmatrix}
\begin{bmatrix}x\\ y\\ z\end{bmatrix}
=
\begin{bmatrix}2\\ 12\\ 2\end{bmatrix}.
$$

As equations:

$$
\begin{aligned}
x+2y+z &= 2,\\
3x+8y+z &= 12,\\
4y+z &= 2.
\end{aligned}
$$

### Step one: clear x from row two

The first pivot is the $1$ in the top-left corner. To eliminate the $3$ below it, the multiplier is $3$: subtract three times row one from row two.

$$
\begin{aligned}
\text{row two} &: 3x+8y+z=12\\
3\times\text{row one} &: 3x+6y+3z=6\\
\text{subtract} &: 0x+2y-2z=6.
\end{aligned}
$$

In matrix terms row two becomes $[0,\ 2,\ -2]$, and the right-hand side becomes $12-3\cdot 2=6$.

The first entry of row three is already $0$, so its multiplier is $0$ and the step is skipped.

### Step two: clear y from row three

The first nonzero entry of row two is $2$: the second pivot. Row three has $4$ in the $y$ position, so the multiplier is $2$: subtract twice row two from row three.

$$
\begin{aligned}
\text{row three} &: 0x+4y+z=2\\
2\times\text{row two} &: 0x+4y-4z=12\\
\text{subtract} &: 0x+0y+5z=-10.
\end{aligned}
$$

So

$$
U=
\begin{bmatrix}
1 & 2 & 1\\
0 & 2 & -2\\
0 & 0 & 5
\end{bmatrix},
\qquad
\mathbf{c}=
\begin{bmatrix}2\\ 6\\ -10\end{bmatrix}.
$$

The pivots are $1,\ 2,\ 5$: all on the diagonal, none zero.

> **Key takeaway**: Elimination repeatedly uses the current pivot to clear the entries beneath it, until the matrix is upper triangular.

### Back substitution

Write $U\mathbf{x}=\mathbf{c}$ back as equations:

$$
\begin{aligned}
x+2y+z &= 2,\\
2y-2z &= 6,\\
5z &= -10.
\end{aligned}
$$

From the last row:

$$
z=-2.
$$

Substitute into the second:

$$
2y-2(-2)=6 \;\Longrightarrow\; 2y+4=6 \;\Longrightarrow\; y=1.
$$

Then the first:

$$
x+2(1)+(-2)=2 \;\Longrightarrow\; x=2.
$$

The solution is $(2,1,-2)$. Check against the original second equation:

$$
3(2)+8(1)+(-2)=6+8-2=12.
$$

## When elimination fails

Failure has a precise meaning: **you cannot produce enough nonzero pivots**.

### Case one: zero in the pivot position, but a nonzero below it

If the first entry is $0$, it cannot serve as a pivot. That does not mean the system is unsolvable: exchange rows and bring a nonzero entry into the pivot position.

In the lecture's variant, changing the $8$ in row two to $6$ makes row two $[0,\ 0,\ -2]$ after the first step, so the second pivot is $0$. But row three has $4$ in the $y$ position, so swapping rows two and three rescues the process. This is a **temporary failure**, fixed by a row exchange.

### Case two: zero pivot with only zeros below

If the pivot position is $0$ and nothing below it is nonzero, the pivot simply does not exist. The matrix is **singular**, not invertible, and the system has either no solution or infinitely many.

The lecture's variant changes the bottom-right $1$ to $-4$. The first two steps are unchanged, but the last row becomes $[0,\ 0,\ 0]$, so the third pivot vanishes.

Watch that one entry. Leaving it at $1$, subtracting twice row two (whose third entry is $-2$) gives $1-2\cdot(-2)=5$, the pivot above. Change it to $-4$ and the same slot becomes $-4-2\cdot(-2)=0$: no pivot.

Two pivots instead of three: the matrix is singular.

### A by-product: the determinant is the product of pivots

When no row exchanges are needed,

$$
\det A = 1\cdot 2\cdot 5 = 10.
$$

The determinant lecture proves this properly; here it arrives as a by-product of elimination.

```interactive
scene: row-reduction
```

*Figure: Start from the lecture example and click the row-operation buttons one at a time: track the multiplier, the matching update of the augmented column $b$, and why the current system keeps the same solutions. Then switch to "Change 8 to 6" to see how swapping $r_2\leftrightarrow r_3$ rescues a zero pivot, and to "Change 1 to -4" to find the contradictory row. Why does a zero pivot not always mean the matrix is singular, and what do skipping a column, swapping rows, and reaching $0=-10$ each tell you?*

## Rewriting elimination in matrix language

So far elimination is "operations on rows". The key move in linear algebra is to write the operations themselves as matrices.

### Left versus right multiplication

- **Matrix times vector**: a linear combination of the columns.
- **Row vector times matrix**: a linear combination of the rows.

These two sentences explain elimination matrices. The lecture's rule:

> Left multiplication does row operations; right multiplication does column operations.

Elimination touches rows only, so every elimination matrix sits on the **left**.

### The first step: $E_{21}$

"Subtract three times row one from row two, leaving rows one and three alone" is

$$
E_{21}=
\begin{bmatrix}
1 & 0 & 0\\
-3 & 1 & 0\\
0 & 0 & 1
\end{bmatrix}.
$$

Check row two: it is $-3$ times row one plus $1$ times row two:

$$
-3\begin{bmatrix}1&2&1\end{bmatrix}
+1\begin{bmatrix}3&8&1\end{bmatrix}
=\begin{bmatrix}0&2&-2\end{bmatrix}.
$$

That is exactly the eliminated row. Row one is picked out by $[1,0,0]$ and row three by $[0,0,1]$, so both are unchanged.

### The second step: $E_{32}$

"Subtract twice row two from row three" gives

$$
E_{32}=
\begin{bmatrix}
1 & 0 & 0\\
0 & 1 & 0\\
0 & -2 & 1
\end{bmatrix}.
$$

> **Derivation**: Putting them together
>
> $$
> E_{32}E_{21}A=U.
> $$
>
> The **associative law** lets you move the parentheses:
>
> $$
> (E_{32}E_{21})A=E_{32}(E_{21}A).
> $$
>
> The **commutative law fails**: $E_{21}E_{32}\neq E_{32}E_{21}$. The matrices must stay in their Gaussian order.
>
> This matters in practice: the order of elimination steps is part of the transformation and cannot be rearranged freely.


## Permutation matrices

Row exchanges also need a matrix. Swap two rows of the identity and you get a **permutation matrix** $P$. For $2\times 2$:

$$
P=\begin{bmatrix}0&1\\1&0\end{bmatrix},
\qquad
P\begin{bmatrix}a&b\\c&d\end{bmatrix}
=\begin{bmatrix}c&d\\a&b\end{bmatrix}.
$$

Because left multiplication acts on rows, $P$ goes on the left to swap rows.

To swap **columns**, $P$ must go on the right:

$$
\begin{bmatrix}a&b\\c&d\end{bmatrix}
\begin{bmatrix}0&1\\1&0\end{bmatrix}
=\begin{bmatrix}b&a\\d&c\end{bmatrix}.
$$

That contrast is the whole "left rows, right columns" rule in one example.

## Inverses: undoing one elimination step

$E_{21}$ subtracts three times row one from row two. To undo it, add three times row one back:

$$
E_{21}^{-1}=
\begin{bmatrix}
1 & 0 & 0\\
3 & 1 & 0\\
0 & 0 & 1
\end{bmatrix}.
$$

Check:

$$
E_{21}^{-1}E_{21}=I.
$$

The intuition is direct: **an inverse is the matrix that performs the step backwards**. The general method for finding inverses is the next lecture.

## Takeaways

- Elimination turns $A$ into upper triangular $U$ and simultaneously turns $\mathbf{b}$ into $\mathbf{c}$.
- A pivot cannot be zero; try a row exchange, and if none is possible the matrix is singular.
- Back substitution starts at the last row and works upward.
- Each elimination step is a left multiplication by an elementary matrix, so $E_{32}E_{21}A=U$.
- Matrix multiplication is associative but not commutative.
- Left multiplication acts on rows, right multiplication on columns; permutations swap rows or columns.
- The inverse of an elementary matrix reverses its operation.

> **Pitfall**: Treating matrix multiplication as commutative: left multiplication acts on rows and right multiplication on columns, and neither multipliers nor inverses may be reordered freely.

## Check your understanding

**1. For the example, write the multiplier of the second elimination step and explain why it is that value.**

> **Reference answer**: The multiplier is $2$. The step must clear the $y$-entry in row three; the current pivot is the $2$ in position $(2,2)$, and the entry to clear is $4$. The multiplier is "entry to clear ÷ pivot", so $\dfrac{4}{2}=2$: row three minus twice row two,
> $$
> [0,4,1]-2[0,2,-2]=[0,0,5],
> $$
> with the right-hand side becoming $2-2\cdot6=-10$.

**2. Why is changing the $8$ to $6$ only a "temporary failure", while changing the bottom-right $1$ to $-4$ is a real failure?**

> **Reference answer**: A temporary failure means the pivot slot is zero but **something nonzero lies below it**, so a row swap can bring it up. With the $8$ changed to $6$, the first step makes row two $[0,0,-2]$, so position $(2,2)$ is zero; but row three still has $y$-entry $4\ne0$, and swapping rows two and three restores a pivot. A real failure means the pivot slot is zero and **everything below is zero too**. With the $1$ changed to $-4$, $\begin{bmatrix}0&4&-4\end{bmatrix}-2\begin{bmatrix}0&2&-2\end{bmatrix}=[0,0,0]$: the third row becomes entirely zero, the third pivot disappears, and the matrix is singular.

**3. Write the $2\times 2$ permutation matrix that swaps rows, and verify what left and right multiplication each do.**

> **Reference answer**: $P=\begin{bmatrix}0&1\\1&0\end{bmatrix}$. Left multiplication swaps rows:
> $$
> P\begin{bmatrix}a&b\\c&d\end{bmatrix}
> =\begin{bmatrix}c&d\\a&b\end{bmatrix}.
> $$
> Right multiplication swaps columns:
> $$
> \begin{bmatrix}a&b\\c&d\end{bmatrix}P
> =\begin{bmatrix}b&a\\d&c\end{bmatrix}.
> $$
> The reason is again "left acts on rows, right acts on columns".

**4. Why is the inverse of $E_{21}$ "add three times row one" rather than "subtract three times row one"?**

> **Reference answer**: $E_{21}$ performs "row two $\leftarrow$ row two $-3\times$ row one". Its inverse must undo exactly that, hence "row two $\leftarrow$ row two $+3\times$ row one":
> $$
> E_{21}^{-1}=\begin{bmatrix}1&0&0\\3&1&0\\0&0&1\end{bmatrix}.
> $$
> Check:
> $$
> E_{21}^{-1}E_{21}=\begin{bmatrix}1&0&0\\3&1&0\\0&0&1\end{bmatrix}\begin{bmatrix}1&0&0\\-3&1&0\\0&0&1\end{bmatrix}=\begin{bmatrix}1&0&0\\0&1&0\\0&0&1\end{bmatrix}.
> $$
> Subtracting again would repeat the operation, leaving row two as its old value minus six times row one — further from the identity, not closer.

**5. Compute the determinant of the example from the pivots and compare with direct expansion.**

> **Reference answer**: The pivots are $1,2,5$, so $\det A=1\cdot2\cdot5=10$. Expanding along the first row:
> $$
> \det A=1\begin{vmatrix}8&1\\4&1\end{vmatrix}-2\begin{vmatrix}3&1\\0&1\end{vmatrix}+1\begin{vmatrix}3&8\\0&4\end{vmatrix}
> =1(8-4)-2(3-0)+1(12-0)
> =4-6+12=10.
> $$
> The two agree. The pivot-product rule holds when no row exchanges were used; each swap would multiply the determinant by $-1$.

## How it connects

This lecture supplies both the algorithm and the matrix language. The next lecture develops matrix multiplication and inverses in general: how to recognize an invertible matrix and how to compute $A^{-1}$ systematically. Later, elimination is rewritten as the factorization $A=LU$.

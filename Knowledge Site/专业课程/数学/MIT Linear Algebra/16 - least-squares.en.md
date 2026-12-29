---
slug: "16-least-squares"
title: "Projection Matrices and Least Squares"
summary: "The projection matrix carried through a numerical example: the best line through three points is C = 2/3, D = 1/2, and AᵀA is invertible exactly when the columns of A are independent."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "linear-algebra"
  - "least-squares"
  - "projection-matrix"
  - "normal-equations"
sources:
  - kind: "video"
    title: "16. Projection Matrices and Least Squares"
    url: "https://www.youtube.com/watch?v=osh80YCg_GM"
    author: "Gilbert Strang, MIT OpenCourseWare"
    publishedAt: "2009-05-07"
---

## Two extreme cases as a check

$$
P=A(A^\top A)^{-1}A^\top .
$$

**Case one: $\mathbf{b}$ is already in the column space.** Then $\mathbf{b}=A\mathbf{x}$, and

$$
P\mathbf{b}=A(A^\top A)^{-1}A^\top A\mathbf{x}=A\mathbf{x}=\mathbf{b}.
$$

The projection does not move it.

**Case two: $\mathbf{b}$ is perpendicular to the column space.** Then $\mathbf{b}\in N(A^\top)$, so $A^\top\mathbf{b}=\mathbf{0}$ and $P\mathbf{b}=\mathbf{0}$.

A general vector splits as

$$
\mathbf{b}=P\mathbf{b}+(I-P)\mathbf{b},
$$

the first part in the column space and the second perpendicular to it. $I-P$ is also a projection matrix, onto the orthogonal complement. It is likewise symmetric and idempotent:

$$
(I-P)^\top=I-P,\qquad (I-P)^2=I-P.
$$

## Timeline

| Time | Topic |
| --- | --- |
| 0:07 | Reviewing the projection formula |
| 7:44 | $I-P$ is also a projection |
| 11:11 | The matrix for the three-point fit |
| 15:06 | Two pictures: projection and best line |
| 24:32 | Partial derivatives in $C$ and $D$ |
| 27:52 | Solving $C=\dfrac{2}{3}$, $D=\dfrac{1}{2}$ |
| 31:58 | The error is orthogonal to the column space |
| 40:18 | The proof by dot product |
| 46:23 | A preview of orthonormal vectors |

## Computing least squares

Fit a line $b=C+Dt$ to the points $(1,1),(2,2),(3,2)$.

$$
A=\begin{bmatrix}1&1\\1&2\\1&3\end{bmatrix},
\qquad
\mathbf{x}=\begin{bmatrix}C\\D\end{bmatrix},
\qquad
\mathbf{b}=\begin{bmatrix}1\\2\\2\end{bmatrix}.
$$

### Step 1: form $A^\top A$ and $A^\top\mathbf{b}$

$$
A^\top A=
\begin{bmatrix}1&1&1\\1&2&3\end{bmatrix}
\begin{bmatrix}1&1\\1&2\\1&3\end{bmatrix}
=
\begin{bmatrix}3&6\\6&14\end{bmatrix}.
$$

$$
A^\top\mathbf{b}=
\begin{bmatrix}1&1&1\\1&2&3\end{bmatrix}
\begin{bmatrix}1\\2\\2\end{bmatrix}
=
\begin{bmatrix}5\\11\end{bmatrix}.
$$

### Step 2: solve the normal equations

$$
\begin{cases}
3C+6D=5,\\
6C+14D=11.
\end{cases}
$$

Multiply the first by 2: $6C+12D=10$. Subtract from the second:

$$
2D=1\quad\Longrightarrow\quad D=\frac12.
$$

Back-substitute: $3C+3=5$, so

$$
C=\frac23.
$$

The best line is

$$
b=\frac23+\frac12 t.
$$

### Step 3: projection and error vectors

$$
\mathbf{p}=A\hat{\mathbf{x}}=
\begin{bmatrix}
\frac23+\frac12\\
\frac23+1\\
\frac23+\frac32
\end{bmatrix}
=
\begin{bmatrix}\frac{7}{6}\\\frac{5}{3}\\\frac{13}{6}\end{bmatrix}.
$$

$$
\mathbf{e}=\mathbf{b}-\mathbf{p}=
\begin{bmatrix}1\\2\\2\end{bmatrix}
-
\begin{bmatrix}\frac{7}{6}\\\frac{5}{3}\\\frac{13}{6}\end{bmatrix}
=
\begin{bmatrix}-\frac{1}{6}\\\frac{1}{3}\\-\frac{1}{6}\end{bmatrix}.
$$

Check orthogonality:

$$
\mathbf{e}\cdot(1,1,1)=-\frac16+\frac13-\frac16=0,
$$

$$
\mathbf{e}\cdot(1,2,3)=-\frac16+\frac23-\frac12=0.
$$

The error is perpendicular to both columns of $A$, hence to the whole column space. Also

$$
\mathbf{p}\cdot\mathbf{e}
=\frac76\left(-\frac16\right)+\frac53\cdot\frac13+\frac{13}{6}\left(-\frac16\right)
=\frac{-7+20-13}{36}=0.
$$

### Two pictures of one calculation

- **Data picture:** three points, a line, and three vertical errors. Minimize $e_1^2+e_2^2+e_3^2$.
- **Vector picture:** $\mathbf{b}$ decomposes into $\mathbf{p}$ in the column space and $\mathbf{e}$ perpendicular to it.

$C$ and $D$ are the coefficients that combine the two columns into $\mathbf{p}$. The pictures are the same numbers drawn two ways.

Draw $\mathbf{b}$, its projection $\mathbf{p}=A\hat{\mathbf{x}}$ inside the column space, and the residual $\mathbf{e}=\mathbf{b}-\mathbf{p}$ as a right triangle: $\mathbf{e}$ is perpendicular to the whole plane $C(A)$, and the right panel translates that geometric fact into the normal equation.

![3D perspective of the column-space plane C(A): the vector b from O lies outside the plane, its projection is p = A x̂ inside C(A), and the error vector e = b − p from p to b is perpendicular to the plane with a right-angle mark; the right panel derives e ⊥ C(A) ⇒ Aᵀ(b − A x̂) = 0 ⇒ AᵀA x̂ = Aᵀb (normal equations) and gives the three-point example x̂ = (2/3, 1/2), p = (7/6, 5/3, 13/6), e = (−1/6, 1/3, −1/6)](/images/pro-math/mit-la-least-squares-proj-en.svg)

*Figure: least squares is the orthogonal projection of b onto C(A); the residual e = b − p perpendicular to C(A) is equivalent to the normal equation AᵀA x̂ = Aᵀb.*

```interactive
scene: least-squares
```

*Figure: keep the three points (1, 1), (2, 2), (3, 2) and b = C + Dt, and drag the fitted line to watch the vertical segments. These are vertical residuals yᵢ − (C + Dtᵢ), not perpendicular distances from the points to the line. After dragging away from C = 2/3, D = 1/2, why are e·(1, 1, 1) and e·(1, 2, 3) nonzero?*

## The normal equations from calculus

Minimize

$$
E(C,D)=(C+D-1)^2+(C+2D-2)^2+(C+3D-2)^2.
$$

Set the partial derivative with respect to $C$ to zero:

$$
2(C+D-1)+2(C+2D-2)+2(C+3D-2)=0,
$$

which simplifies to $3C+6D=5$.

Set the partial derivative with respect to $D$ to zero:

$$
2(C+D-1)\cdot1+2(C+2D-2)\cdot2+2(C+3D-2)\cdot3=0,
$$

which simplifies to $6C+14D=11$.

These are exactly the normal equations. Squaring pays off here: the derivative stays linear.

### A limitation

A point far from the line has its error squared, so it can dominate and drag the fit. Statisticians call such a point an **outlier** and have developed robust regression in response. Least squares remains the most widely used method, but it is not the only one.

> **Proof**: $A^\top A$ is invertible when the columns are independent
>
> This is the central fact of the chapter, since the whole computation depends on $(A^\top A)^{-1}$ existing.
>
> Assume the columns of $A$ are independent. To show $A^\top A$ is invertible, it suffices to show $N(A^\top A)=\{\mathbf{0}\}$.
>
> Suppose
>
> $$
> A^\top A\mathbf{x}=\mathbf{0}.
> $$
>
> Multiply on the left by $\mathbf{x}^\top$:
>
> $$
> \mathbf{x}^\top A^\top A\mathbf{x}=0.
> $$
>
> The left side is
>
> $$
> (A\mathbf{x})^\top(A\mathbf{x})=\|A\mathbf{x}\|^2.
> $$
>
> A zero norm forces $A\mathbf{x}=\mathbf{0}$.
>
> Independence of the columns means the null space contains only the zero vector, so
>
> $$
> \mathbf{x}=\mathbf{0}.
> $$
>
> Hence $N(A^\top A)=\{\mathbf{0}\}$ and $A^\top A$ is invertible.
>
> **Converse**:
>
> If the columns are dependent, some nonzero $\mathbf{x}$ has $A\mathbf{x}=\mathbf{0}$, hence $A^\top A\mathbf{x}=\mathbf{0}$, so $A^\top A$ is singular. Therefore
>
> $$
> A^\top A\text{ is invertible}\iff \text{the columns of }A\text{ are independent}.
> $$


## Checking the example

For

$$
A=\begin{bmatrix}1&1\\1&2\\1&3\end{bmatrix},
$$

$$
A^\top A=\begin{bmatrix}3&6\\6&14\end{bmatrix},
\qquad
\det=3\cdot14-36=42-36=6\neq0.
$$

The columns $(1,1,1)$ and $(1,2,3)$ are not multiples, so they are indeed independent.

## Takeaways

> **Key takeaway**: The least-squares solution solves the normal equations $A^{\top}A\hat{\mathbf{x}}=A^{\top}\mathbf{b}$ and is geometrically the projection of $\mathbf{b}$ onto the column space; $A^{\top}A$ is invertible when the columns are independent.

> **Theorem**: If the columns of $A$ are independent then $A^{\top}A$ is invertible; more generally $A^{\top}A$ is invertible iff $N(A)=\{\mathbf{0}\}$.

- A projection splits $\mathbf{b}$ into a column-space part $P\mathbf{b}$ and an orthogonal part $(I-P)\mathbf{b}$.
- Least squares is given by the normal equations and is geometrically a projection.
- The three-point fit is $b=\dfrac{2}{3}+\dfrac{t}{2}$, with an error vector orthogonal to the column space.
- The normal equations also follow by differentiating the squared error.
- $A^\top A$ is invertible exactly when $A$ has independent columns, proved via $N(A^\top A)=N(A)$.

> **Pitfall**: Reading the least-squares projection as projecting data points onto the fitted line: the real projection is in vector space, mapping $\mathbf{b}$ onto the column space of $A$.

## Check your understanding

**1. Why is $I-P$ a projection matrix, and onto which space does it project?**

> **Reference answer**: Check the two properties:
> $$
> (I-P)^\top=I^\top-P^\top=I-P,
> $$
> $$
> (I-P)^2=I-2P+P^2=I-2P+P=I-P,
> $$
> so $I-P$ is symmetric and idempotent — a projection matrix.
>
> It projects onto the orthogonal complement of $C(A)$, namely the left null space $N(A^\top)$. Two observations: for any $\mathbf{b}$, $(I-P)\mathbf{b}=\mathbf{b}-P\mathbf{b}$ is exactly the error $\mathbf{e}$, already shown orthogonal to $C(A)$; and if $\mathbf{b}\in C(A)$ then $P\mathbf{b}=\mathbf{b}$, so $(I-P)\mathbf{b}=\mathbf{0}$, meaning $I-P$ collapses the column space to zero. Thus
> $$
> \mathbf{b}=\underbrace{P\mathbf{b}}_{\in C(A)}+\underbrace{(I-P)\mathbf{b}}_{\in N(A^\top)}
> $$
> is the decomposition of $\mathbf{b}$ along the two orthogonal complementary subspaces.

**2. Differentiate $E(C,D)$ and verify that you recover the normal equations.**

> **Reference answer**: The objective is
> $$
> E(C,D)=(C+D-1)^2+(C+2D-2)^2+(C+3D-2)^2 .
> $$
> Differentiate with respect to $C$ and set to zero:
> $$
> \frac{\partial E}{\partial C}=2\big[(C+D-1)+(C+2D-2)+(C+3D-2)\big]=0,
> $$
> which simplifies to $3C+6D-5=0$, i.e. $3C+6D=5$.
>
> Differentiate with respect to $D$ and set to zero:
> $$
> \frac{\partial E}{\partial D}=2\big[(C+D-1)\cdot1+(C+2D-2)\cdot2+(C+3D-2)\cdot3\big]=0,
> $$
> which simplifies to $6C+14D-11=0$, i.e. $6C+14D=11$.
>
> Both equations are exactly
> $$
> \begin{bmatrix}3&6\\6&14\end{bmatrix}\begin{bmatrix}C\\D\end{bmatrix}
> =\begin{bmatrix}5\\11\end{bmatrix}
> \quad\Longleftrightarrow\quad
> A^\top A\hat{\mathbf{x}}=A^\top\mathbf{b}.
> $$
> This is the payoff of squaring: the derivative is still linear, so the optimum solves a linear system.

**3. For the three-point example, verify $\mathbf{p}\cdot\mathbf{e}=0$.**

> **Reference answer**: With
> $$
> \mathbf{p}=\begin{bmatrix}\frac{7}{6}\\\frac{5}{3}\\\frac{13}{6}\end{bmatrix},
> \qquad
> \mathbf{e}=\begin{bmatrix}-\frac{1}{6}\\\frac{1}{3}\\-\frac{1}{6}\end{bmatrix},
> $$
> multiply term by term and add:
> $$
> \mathbf{p}\cdot\mathbf{e}
> =\frac76\left(-\frac16\right)+\frac53\cdot\frac13+\frac{13}{6}\left(-\frac16\right)
> =-\frac{7}{36}+\frac{5}{9}-\frac{13}{36}.
> $$
> Over the common denominator $36$: $-\dfrac{7}{36}+\dfrac{20}{36}-\dfrac{13}{36}=\dfrac{0}{36}=0$.
>
> So $\mathbf{p}\perp\mathbf{e}$. This is the right triangle $\mathbf{b}=\mathbf{p}+\mathbf{e}$, with $\mathbf{p}$ the foot of $\mathbf{b}$ on the column space.

**4. Prove $N(A^\top A)=N(A)$, naming what each step uses.**

> **Reference answer**: Two inclusions.
>
> $N(A)\subseteq N(A^\top A)$: if $A\mathbf{x}=\mathbf{0}$, multiply on the left by $A^\top$ to get $A^\top A\mathbf{x}=\mathbf{0}$. This uses only matrix multiplication and the definition of the zero vector.
>
> $N(A^\top A)\subseteq N(A)$: if $A^\top A\mathbf{x}=\mathbf{0}$, multiply on the left by $\mathbf{x}^\top$:
> $$
> 0=\mathbf{x}^\top A^\top A\mathbf{x}=(A\mathbf{x})^\top(A\mathbf{x})=\|A\mathbf{x}\|^2 .
> $$
> This uses $\mathbf{x}^\top A^\top=(A\mathbf{x})^\top$. Finally, a squared norm is zero exactly when the vector is zero (positive definiteness), so $A\mathbf{x}=\mathbf{0}$.
>
> Both inclusions give $N(A^\top A)=N(A)$; the dimensions and ranks agree as well.

**5. If the points were $(1,1),(2,2),(3,3)$, what would the best line and the error be?**

> **Reference answer**: The three points lie exactly on $b=t$, so the best line is $b=t$, i.e. $C=0$, $D=1$, and the error is zero.
>
> Check with the normal equations. Here
> $$
> A=\begin{bmatrix}1&1\\1&2\\1&3\end{bmatrix},
> \qquad
> \mathbf{b}=\begin{bmatrix}1\\2\\3\end{bmatrix},
> $$
> $$
> A^\top A=\begin{bmatrix}3&6\\6&14\end{bmatrix},
> \qquad
> A^\top\mathbf{b}=\begin{bmatrix}1+2+3\\1+4+9\end{bmatrix}=\begin{bmatrix}6\\14\end{bmatrix}.
> $$
> Solve $3C+6D=6$ and $6C+14D=14$: the first gives $C=2-2D$; substituting yields $12-12D+14D=14$, so $2D=2$, $D=1$, and $C=0$. Hence $\mathbf{p}=A\hat{\mathbf{x}}=(1,2,3)^\top=\mathbf{b}$, the error is $\mathbf{e}=\mathbf{b}-\mathbf{p}=\mathbf{0}$, consistent with the points lying on the line.

## How this connects to the course

The previous lecture built the projection formula; this one finishes the arithmetic and proves invertibility. The next changes the basis to the best possible columns — orthonormal vectors — so that projection and least squares require almost no inversion.

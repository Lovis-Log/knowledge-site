---
slug: "08-nonsquare-matrices"
title: "Nonsquare Matrices: Transformations Between Dimensions"
summary: "A matrix need not be square. The number of columns says how many basis vectors the input space has; the number of rows says how many coordinates describe each landing spot — so 3×2 goes from the plane into space, and 2×3 from space onto the plane."
updatedAt: "2026-12-26"
content_type: "video-course"
categories: [mathematics]
tags: [nonsquare-matrix, dimension, column-space, rank]
sources:
  - kind: "video"
    title: "Nonsquare matrices as transformations between dimensions | Chapter 8, Essence of linear algebra"
    url: "https://www.youtube.com/watch?v=v8VSDg_WQlA"
    author: "3Blue1Brown"
    publishedAt: "2016-08-17"
---

## The thread of the lecture

Every matrix so far has been square: $2\times2$ kneading the plane, $3\times3$ kneading space.

But a matrix need not be square. Once rows and columns differ in number, it describes a transformation **between different dimensions**. This chapter extends the "matrix = transformation" language to that case and gives a simple rule for reading a matrix's shape.

> **Key takeaway**: Matrices need not be square: the number of columns is the input dimension and the number of rows the output dimension; $3\times2$ maps the plane into 3D space while $2\times3$ presses 3D space onto a plane.

## Timeline

| Time | Topic |
| --- | --- |
| 1:46 | A $3\times2$ matrix: two columns mean 2D input, three rows mean 3D landing spots |
| 2:16 | The column space is a plane through the origin in 3D, and the matrix is still full rank |
| 2:42 | A $2\times3$ matrix: 3D input, 2D output |
| 3:12 | A $1\times2$ matrix maps the plane onto the number line |
| 3:37 | Linearity: evenly spaced points stay evenly spaced |
| 3:52 | Such maps are closely tied to the dot product |

## Reading a matrix's shape

The rule is simple once you think it through:

- **Columns = dimension of the input space.** Each column is "where one basis vector lands," so the number of columns is the number of input basis vectors.
- **Rows = dimension of the output space.** Each column is described by that many coordinates, so the landing spots live in that many dimensions.

Hence:

| Shape | Meaning |
| --- | --- |
| $3\times2$ | plane → space |
| $2\times3$ | space → plane |
| $1\times2$ | plane → number line |

## $3\times2$: from the plane into space

A $3\times2$ matrix has two columns, each with three numbers.

Two columns mean the input space has two basis vectors — the input is 2D. Three coordinates per column mean the landing spots sit in 3D.

So it maps the plane into three-dimensional space. All possible landing spots form **a plane through the origin in 3D**, since only two independent directions are available.

Interestingly, provided its two columns are not collinear, this matrix is **still full rank**. Rank is the dimension of the column space, which here is 2 — the maximum possible $\min(3,2)=2$ (full column rank). Full rank here means "the input was not squashed further," not "the output fills the whole target space."

## $2\times3$: from space onto the plane

Reverse it: a $2\times3$ matrix has three columns of two numbers each.

Three columns mean three input basis vectors — a 3D input. Two coordinates per column mean the landing spots lie in a plane.

So it crushes all of 3D onto a plane. Imagining an object passing through such a map is genuinely uncomfortable — one dimension of space is squeezed out of existence.

![Reading non-square matrix shapes: the 3×2 matrix A sends the plane into 3D, its two columns (1,0,1) and (0,1,1) spanning a plane; the 2×3 matrix B flattens 3D onto the plane, with column (1,1) equal to the sum of (1,0) and (0,1)](/images/visuals-3b1b/la-08-nonsquare-dims-en.svg)

*Figure: Read the shape first — columns = input dimension, rows = output dimension. Left, the 3×2 matrix has 2 columns (2 input basis vectors) and 3 rows (3 coordinates per tip): columns (1,0,1) and (0,1,1) span a plane in space, rank $2=\min(3,2)$. Right, the 2×3 matrix has 3 input columns and only 2 output coordinates: col 3 = col 1 + col 2, so space is crushed onto a plane while rank stays $2=\min(2,3)$.*

## $1\times2$: from the plane to a number line

One-dimensional space is just the number line. A $1\times2$ matrix has two columns, each with a single entry.

It takes a 2D vector and returns a number.

Here "grid lines stay parallel and evenly spaced" is awkward to draw, because the squashing is so severe. The more useful test for linearity: **a line of evenly spaced dots remains evenly spaced after mapping onto the number line**.

Together with sending the origin to $0$, that condition captures linearity in this setting: keeping points evenly spaced along any line means scaling distances along it by a constant factor — exactly what a linear map looks like when the output is one-dimensional.

Such matrices play a starring role in the next chapter: a $1\times2$ matrix **is** a dot product wearing a matrix costume.

> **Pitfall**: Do not import square-matrix intuitions blindly: the rank is at most $\min(\text{rows},\text{columns})$, so a $3\times2$ matrix can be full rank at 2 while its column space is still only a plane inside 3D space.

## What this chapter establishes

- Matrices need not be square; nonsquare matrices describe linear maps between dimensions.
- Columns = input dimension (how many input basis vectors).
- Rows = output dimension (how many coordinates per landing spot).
- $3\times2$ maps the plane into 3D, its column space a plane through the origin; it is still full rank because rank equals the input dimension.
- $2\times3$ crushes 3D onto a plane.
- $1\times2$ maps the plane to the number line; linearity shows up as "evenly spaced points stay evenly spaced."
- A $1\times2$ matrix is intimately related to the dot product, the subject of the next chapter.

## Check your understanding

**1. Why is the column space of a $3\times2$ matrix a plane rather than all of 3D?**

> **Reference answer**: because it has only two columns, and the column space is their span. Two vectors (if not collinear) span only a two-dimensional subspace, which in 3D is a plane through the origin. Filling 3D would require three linearly independent columns.

**2. Why can a $3\times2$ matrix still be called "full rank"?**

> **Reference answer**: because rank is the dimension of the column space, and full rank means the rank reaches its maximum possible value $\min(\text{rows},\text{columns})$, which for a $3\times2$ matrix is the column count 2 (full column rank). Provided the two columns are not collinear, the column space is 2D, so it is full rank. Full rank here means "the input space was not squashed further," not "the output covers the whole target space." The output is only a plane inside 3D, yet no additional information was lost from the input.

**3. Can a $2\times3$ matrix have an inverse?**

> **Reference answer**: no. It crushes 3D onto 2D, necessarily losing one dimension of information, so distinct inputs land on the same output. An inverse would have to restore each output to a unique input, which is impossible. Only square matrices (with non-zero determinant) can be invertible.

**4. Why does the linearity test for a $1\times2$ matrix use "evenly spaced points stay evenly spaced"?**

> **Reference answer**: because the output is one-dimensional, so there is no 2D grid to watch and "grid lines parallel and evenly spaced" has nothing to grip. The essence of linearity is preserving linear combinations, which in a 1D output means keeping the origin at zero and scaling distances along any line by a constant factor: if equally spaced input points remain equally spaced and zero maps to zero, that characterizes a linear map into 1D.

**5. Why is a $1\times2$ matrix related to the dot product?**

> **Reference answer**: because applying it to a 2D vector computes "multiply the two coefficients by the two components and add" — the arithmetic form of a dot product. The next chapter shows that this number equals the projection of the vector onto some direction, scaled by that direction's length, which links "matrix multiplication" and "projection," two things that look unrelated.

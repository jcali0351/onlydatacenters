# What the character-panel test's remains check finds

`tools/panelcount.cjs`, 40 rounds in one page, main and the branch by turns (main is `60dd5c6`, whose game files are those of
`c741f10`; the branch is `103bdcb`). The test needs 18 bodies on a desktop, 14 on a phone, and more than 8 scraps on both.

| tree | screen | scraps in 40 rounds | mean | least | most | bodies | loose pieces | rounds below the check |
|---|---|---|---|---|---|---|---|---|
| main | desktop | 34 37 46 45 48 42 36 38 38 42 38 36 35 41 40 42 37 42 42 39 44 42 40 44 41 41 43 38 34 46 48 33 38 30 37 42 47 35 35 40 | 39.9 | 30 | 48 | 20 | 40 | 0 |
| main | phone | 8 4 11 9 10 15 8 9 11 9 11 7 12 12 8 10 7 10 13 11 11 8 11 9 12 7 10 13 11 11 8 11 8 17 8 12 12 11 13 12 | 10.3 | 4 | 17 | 16 | 26 | 11 |
| this branch | desktop | 42 38 35 44 43 38 39 37 30 43 42 41 38 37 42 35 40 41 39 45 46 39 38 35 37 49 42 46 44 34 37 37 41 36 38 38 46 45 43 39 | 40.0 | 30 | 49 | 20 | 40 | 0 |
| this branch | phone | 13 10 13 10 9 10 14 12 13 11 13 3 4 10 9 6 12 8 12 9 11 5 11 12 9 11 8 7 9 12 9 10 9 13 11 8 12 10 10 10 | 9.9 | 3 | 14 | 16 | 26 | 8 |
| this branch | desktop | 43 39 44 47 36 40 40 44 38 40 37 41 43 45 34 33 40 43 37 39 39 43 45 39 35 37 46 41 41 45 38 44 38 43 32 39 41 40 43 41 | 40.3 | 32 | 47 | 20 | 40 | 0 |
| this branch | phone | 13 8 6 9 14 12 9 9 13 8 10 10 13 9 11 14 14 11 13 12 12 13 13 10 11 7 11 10 13 12 13 10 10 11 14 7 10 11 8 10 | 10.8 | 6 | 14 | 16 | 26 | 6 |
| main | desktop | 45 43 30 44 41 33 37 41 38 40 35 36 42 41 35 41 42 48 38 43 47 36 43 46 32 35 36 32 35 47 37 35 40 39 38 40 47 39 44 40 | 39.5 | 30 | 48 | 20 | 40 | 0 |
| main | phone | 10 9 9 8 8 10 5 12 9 11 12 14 8 8 8 5 13 5 8 10 9 10 10 9 12 14 10 7 15 8 11 13 8 9 10 7 12 7 11 11 | 9.6 | 5 | 15 | 16 | 26 | 14 |

No page error in any of the eight. A phone falls below the check in 25 of 80 rounds on main and in 14 of 80 on the branch; a
desktop never.

The test itself with one line changed, so that it prints the counts and goes on, six runs a tree by turns; phone scraps:
main 6 · 13 · 9 · 10 · 9 · 11 (one below), the branch 7 · 11 · 14 · 5 · 13 · 7 (three below).

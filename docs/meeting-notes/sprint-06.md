# Sprint 6 (od 15. do 28. 12. 2026.): bilješke

Obavljen rad do 28. 12. 2026. u 19:45.

## Sprint 6: Merged master (završeni rad)

| Što | Zahtjev(i) | PR | Issue | Vlasnik |
| --- | --- | --- | --- | --- |
| Prijava sadržaja, moderacija s razlogom, zapisnik radnji | F-029, F-030, F-032 | #86 | #70, #71, #72, #73 | Ivor |
| Administracija: korisnici i uloge, deaktivacija računa | F-043, F-045 | #85 | #74 | Ivor |
| Demo računi za sve uloge; Google prijava za asistenta | nema | #60 | #69 | Ivor |
| UC dijagram: «include» i «extend» | nema | #61 | #48 | Val (preuzeo Samuelov S5 zadatak) |
| Stranica albuma | F-008 | #78 | #66 | Val |
| Stranica pjesme | F-008 | #90 | #66 | Val |
| MusicBrainz: pretraga izvođača, kostur | F-009 | #82 | #63 | Val |
| Zapisi ispitivanja (CT-22 do CT-30 i ST-21 do ST-24) | nema | #83 | #67 | Val |
| ESLint i Prettier u CI-ju | nema | #87 | #75 | Lea |
| Home.md: ploča i sprintovi 5 do 8 | nema | #68 | #47 | Lea |
| CODEOWNERS prema planu 2. ciklusa | nema | #57 | #55 | Ivor |
| README za production, mail na privatnosti | nema | #84 | nema | Ivor |
| Ocjene, sviđa mi se i recenzije | F-012, F-013 | #91 | #81 | Filip |
| MusicBrainz: pozadinski dohvat izvođača, akcija i čiste funkcije | F-009, NF-04, NF-06 | #88, #89 | #63, #64 | Val |

## Sprint 6: Na pregled (In review)

1. #95 (Val)

## Sprint 6: Nema PR

1. Filip: #79, #80 (samo issueji)
2. Josip: ništa, bez issueja (F-021 do F-023, seed)
3. Lea: #51, #76, #77 (samo issueji)
4. Samuel: #50 (samo issue); F-006, F-008, F-011 bez issueja

## Otvorene točke za pregled 7. 1.

1. Preporuke: odluka ne postoji u 4.1 i 4.5 (Val)
2. ST-19, ST-20: izvesti na javnoj adresi, rezultati u 5.3
3. Samuelovi #50, #52, #53: novi vlasnik ili 7.3
4. F-016 (feed) ovisi o F-011: tko preuzima praćenje?
5. Do 11. 1. sve u masteru, inače opis u 7.3 (#56)
6. Generalna proba demonstracije prije pregleda (#94)

## Demonstracija (vježbe 7. 1., oko 15 minuta)

1. Slušatelj prijavljuje recenziju ili profil, pa moderator na stranici `/moderation` preuzme prijavu i odlučuje uz obavezan razlog. Zapisnik je vidljiv samo za čitanje (F-029 do F-032).
2. Na stranici `/admin` mijenja se uloga korisniku, pokušava se promjena vlastite uloge (prikazuje se poruka greške) i deaktivira se račun. Drugi račun odmah je odjavljen i odbija ponovnu prijavu (F-043, F-045; CT-16 do CT-21).
3. Prijava Googleom demo računom za pojedinu ulogu (#69).
4. Stranice albuma i pjesme s međusobnim poveznicama (#78, #90).
5. CI je zelen: ESLint i Prettier prolaze na masteru (#87).

; Sum a table of bytes and leave the total in A.

        ORG   0100h

COUNT   EQU   5

START   LD    HL,TABLE
        LD    B,COUNT
        XOR   A
LOOP    ADD   A,(HL)
        INC   HL
        DJNZ  LOOP
        LD    (TOTAL),A
        HALT

TABLE   DB    1,2,3,4,5
TOTAL   DS    1

        END

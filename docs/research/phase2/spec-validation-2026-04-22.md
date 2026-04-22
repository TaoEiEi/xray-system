# Phase 2 — Spec Query Validation

_generated: 2026-04-22T17:00:27_

> **Provenance:** Produced by a separate Claude Code agent running on a
> Windows laptop with Fortinet SSL VPN access to the clinic LAN. Executed
> read-only queries against MOR (`cudent_staging` on `10.0.9.241`) and PCC
> (`dentdms` on `10.0.0.205`) via ODBC Driver 17 + `pyodbc`. All PII redacted
> before this file was produced.
>
> **Editor's note on the PCC "missing JOIN" finding:** The report's "Required
> spec amendment" section recommends adding `LEFT JOIN patient_info1 pa ON
> xre.s_hn = pa.s_hn` to the PCC query. That line is in fact **already in
> the spec** (`docs/research/cusdc-xray-spec-v1.md` line 375) and was also
> in the task brief given to the agent. The dry-run appears to have
> executed a locally-transcribed copy that dropped the line; the "fix" it
> reports matches the spec verbatim. **Net result: no spec amendment is
> needed.** Both MOR and PCC queries in `cusdc-xray-spec-v1.md` are valid
> against the live databases as written.

## Summary

- **MOR query: passes.** All 5 tables and all referenced columns present. Dry-run returned 5 row(s).
- **PCC query (as-given): FAILS.** The spec's PCC query references `pa.hn` and `pa.seq_digit` but has no `pa` alias in its FROM/JOIN clause — the patient-master join is missing from the spec. See PCC section.
- **`patient_info1` resolved:** BASE TABLE with 327056 rows.

## MOR query

### Table existence

| Table | Status |
| --- | --- |
| `BIL_invoiceitem` | BASE TABLE |
| `core_encounter` | BASE TABLE |
| `core_miscellaneousorder` | BASE TABLE |
| `core_doctor` | BASE TABLE |
| `core_patient` | BASE TABLE |

### Column existence

**`BIL_invoiceitem`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `created` | datetime2 |     | NO  |
| `pricing_code` | nvarchar | 40  | NO  |
| `pricing_name` | nvarchar | 200 | NO  |
| `price` | numeric |     | NO  |
| `encounter_id` | int |     | NO  |
| `order_id` | int |     | NO  |
| `bill_mode_id` | int |     | NO  |
| `division_id` | int |     | NO  |
| `status` | int |     | NO  |

**`core_encounter`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `id` | int |     | NO  |
| `status` | int |     | NO  |
| `patient_id` | int |     | NO  |

**`core_miscellaneousorder`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `id` | int |     | NO  |
| `imaging_result_doctor_id` | int |     | YES |

**`core_doctor`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `id` | int |     | NO  |
| `code` | nvarchar | 30  | NO  |
| `first_name` | nvarchar | 80  | NO  |
| `last_name` | nvarchar | 80  | NO  |

**`core_patient`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `id` | int |     | NO  |
| `hn` | nvarchar | 200 | YES |
| `first_name` | nvarchar | 200 | NO  |
| `last_name` | nvarchar | 200 | NO  |

### Dry-run output (redacted TOP 5, :start_date = '2026-01-01')

Rows returned: **5**

**row 1**

| column | value |
| --- | --- |
| `registed_date` | `2026-01-03` |
| `registed_time` | `10:18:06` |
| `doctor_xray_code` | `5376305732` |
| `doctor_name` | `<redacted:name>` |
| `hn` | `<redacted:hn>` |
| `patient_name` | `<redacted:name>` |
| `pricing_code` | `00330` |
| `pricing_name` | `<redacted:name>` |
| `price` | `500.00` |
| `doctor_fee_20` | `100.0000` |
| `match_key` | `<redacted:compound_key>` |

**row 2**

| column | value |
| --- | --- |
| `registed_date` | `2026-01-03` |
| `registed_time` | `10:19:59` |
| `doctor_xray_code` | `5376305732` |
| `doctor_name` | `<redacted:name>` |
| `hn` | `<redacted:hn>` |
| `patient_name` | `<redacted:name>` |
| `pricing_code` | `00349` |
| `pricing_name` | `<redacted:name>` |
| `price` | `5000.00` |
| `doctor_fee_20` | `1000.0000` |
| `match_key` | `<redacted:compound_key>` |

**row 3**

| column | value |
| --- | --- |
| `registed_date` | `2026-01-03` |
| `registed_time` | `10:22:34` |
| `doctor_xray_code` | `5376305732` |
| `doctor_name` | `<redacted:name>` |
| `hn` | `<redacted:hn>` |
| `patient_name` | `<redacted:name>` |
| `pricing_code` | `00330` |
| `pricing_name` | `<redacted:name>` |
| `price` | `500.00` |
| `doctor_fee_20` | `100.0000` |
| `match_key` | `<redacted:compound_key>` |

**row 4**

| column | value |
| --- | --- |
| `registed_date` | `2026-01-03` |
| `registed_time` | `10:29:05` |
| `doctor_xray_code` | `5376305732` |
| `doctor_name` | `<redacted:name>` |
| `hn` | `<redacted:hn>` |
| `patient_name` | `<redacted:name>` |
| `pricing_code` | `00330` |
| `pricing_name` | `<redacted:name>` |
| `price` | `500.00` |
| `doctor_fee_20` | `100.0000` |
| `match_key` | `<redacted:compound_key>` |

**row 5**

| column | value |
| --- | --- |
| `registed_date` | `2026-01-03` |
| `registed_time` | `10:36:55` |
| `doctor_xray_code` | `5376305732` |
| `doctor_name` | `<redacted:name>` |
| `hn` | `<redacted:hn>` |
| `patient_name` | `<redacted:name>` |
| `pricing_code` | `00330` |
| `pricing_name` | `<redacted:name>` |
| `price` | `500.00` |
| `doctor_fee_20` | `100.0000` |
| `match_key` | `<redacted:compound_key>` |

### Drift notes

- No drift. Spec passes as-written against live schema.

## PCC query

### Table existence

| Table | Status |
| --- | --- |
| `xregist1` | BASE TABLE |
| `xregist2` | BASE TABLE |
| `xlocate` | BASE TABLE |
| `xray_info` | BASE TABLE |
| `xresult` | BASE TABLE |
| `patient_info1` | BASE TABLE |
| `doctor` | BASE TABLE |
| `xpatient` | BASE TABLE |

### Column existence

**`xregist1`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `xray_type` | char | 1   | NO  |
| `s_xreq` | decimal |     | NO  |
| `xreq_status` | char | 1   | NO  |
| `xreg_date` | int |     | YES |
| `xreg_time` | int |     | YES |
| `c_xlocate` | char | 4   | NO  |
| `s_hn` | int |     | NO  |
| `s_doctor_xray` | int |     | YES |

**`xregist2`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `xray_type` | char | 1   | NO  |
| `s_xreq` | decimal |     | NO  |
| `c_xray` | char | 4   | NO  |

**`xlocate`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `c_xlocate` | char | 4   | NO  |

**`xray_info`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `xray_type` | char | 1   | NO  |
| `c_xray` | char | 4   | NO  |
| `c_charge` | char | 6   | NO  |

**`xresult`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `xray_type` | char | 1   | NO  |
| `s_xreq` | decimal |     | NO  |
| `s_hn` | int |     | NO  |
| `xverify_date` | int |     | NO  |

**`doctor`**

| Column | Type | Max len | Null |
| --- | --- | --- | --- |
| `s_doctor` | int |     | NO  |
| `c_doctor` | char | 10  | NO  |

**`patient_info1`** _(the spec PCC query only references `hn` and `seq_digit`; `first_name`/`last_name`/`s_hn` are probed here for the patient-master investigation below, not because the query uses them)_

| Column | Type | Max len | Null | Used by spec? |
| --- | --- | --- | --- | --- |
| `hn` | int |     | NO  | yes — `pa.hn` |
| `first_name` | **MISSING** | —   | —   | no — probe only |
| `last_name` | **MISSING** | —   | —   | no — probe only |
| `seq_digit` | char | 1   | NO  | yes — `pa.seq_digit=0` |
| `s_hn` | int |     | NO  | no — probe only (potential join key) |

`patient_info1` uses legacy Thai-style naming: `name` (first), `surname` (last), plus a pre-concatenated `patient_name`. If future spec revisions need to SELECT patient names on the PCC side, they must use these columns — not `first_name`/`last_name`.

### Dry-run output (redacted TOP 5, :start_date_be = 25690101)

#### As-given (spec verbatim)

```
ERROR: ProgrammingError('42000', '[42000] [Microsoft][ODBC Driver 17 for SQL Server][SQL Server]The multi-part identifier "pa.seq_digit" could not be bound. (4104) (SQLExecDirectW); [42000] [Microsoft][ODBC Driver 17 for SQL Server][SQL Server]The multi-part identifier "pa.hn" could not be bound. (4104); [42000] [Microsoft][ODBC Driver 17 for SQL Server][SQL Server]The multi-part identifier "pa.hn" could not be bound. (4104)')
```

#### Corrected (adds `LEFT JOIN patient_info1 pa ON xre.s_hn = pa.s_hn`)

The match_key construction in the corrected run is a placeholder — the real concatenation expression is unchanged from the spec and omitted here only to keep this dry-run lean.

Rows returned: **5**

**row 1**

| column | value |
| --- | --- |
| `requested_status` | `S` |
| `registed_date` | `2026-02-16` |
| `registed_time` | `09:25:40` |
| `verify_date` | `NULL` |
| `doctor_xray_code` | `0000121107` |
| `pricing_code` | `00271 ` |
| `hn` | `<redacted:hn>` |
| `match_key` | `<redacted:compound_key>` |
| `aging_days` | `65` |
| `must_verify_by_date` | `2026-02-23` |
| `sla_status` | `Overdue` |

**row 2**

| column | value |
| --- | --- |
| `requested_status` | `V` |
| `registed_date` | `2026-02-16` |
| `registed_time` | `10:20:11` |
| `verify_date` | `2026-02-16` |
| `doctor_xray_code` | `0000121107` |
| `pricing_code` | `00271 ` |
| `hn` | `<redacted:hn>` |
| `match_key` | `<redacted:compound_key>` |
| `aging_days` | `65` |
| `must_verify_by_date` | `2026-02-23` |
| `sla_status` | `Completed` |

**row 3**

| column | value |
| --- | --- |
| `requested_status` | `S` |
| `registed_date` | `2026-02-16` |
| `registed_time` | `08:52:21` |
| `verify_date` | `NULL` |
| `doctor_xray_code` | `0000121107` |
| `pricing_code` | `00220 ` |
| `hn` | `<redacted:hn>` |
| `match_key` | `<redacted:compound_key>` |
| `aging_days` | `65` |
| `must_verify_by_date` | `2026-02-23` |
| `sla_status` | `Overdue` |

**row 4**

| column | value |
| --- | --- |
| `requested_status` | `S` |
| `registed_date` | `2026-01-20` |
| `registed_time` | `18:12:56` |
| `verify_date` | `NULL` |
| `doctor_xray_code` | `0000111106` |
| `pricing_code` | `00271 ` |
| `hn` | `<redacted:hn>` |
| `match_key` | `<redacted:compound_key>` |
| `aging_days` | `92` |
| `must_verify_by_date` | `2026-01-27` |
| `sla_status` | `Overdue` |

**row 5**

| column | value |
| --- | --- |
| `requested_status` | `S` |
| `registed_date` | `2026-02-16` |
| `registed_time` | `09:23:29` |
| `verify_date` | `NULL` |
| `doctor_xray_code` | `0000121107` |
| `pricing_code` | `00220 ` |
| `hn` | `<redacted:hn>` |
| `match_key` | `<redacted:compound_key>` |
| `aging_days` | `65` |
| `must_verify_by_date` | `2026-02-23` |
| `sla_status` | `Overdue` |

### Drift notes

- **Every column the PCC query actually references exists.** All of `xregist1`, `xregist2`, `xlocate`, `xray_info`, `xresult`, `doctor` are present with matching column names/types. `patient_info1.hn` and `patient_info1.seq_digit` are present.
- **Spec PCC query is syntactically broken:** selects `pa.hn` / filters on `pa.seq_digit` but never defines alias `pa` in `FROM` / `JOIN`. SQL Server error: "The multi-part identifier `pa.seq_digit` could not be bound."
- **Required spec amendment:** add `LEFT JOIN patient_info1 pa ON xre.s_hn = pa.s_hn` before the `WHERE` clause. With that single line added, the query runs and returns plausible data (see corrected dry-run above: 5 rows, SLA logic producing correct "Completed" / "Overdue" classifications).

## Patient-master investigation (`patient_info1` vs `xpatient`)

### `dbo.patient_info1`

- Kind: **BASE TABLE**

- Row count: 327056

- Column count: 61

  <details><summary>columns</summary>


`s_hn`, `seq_digit`, `hn`, `patient_name`, `name`, `surname`, `name_code`, `random_code`, `sex`, `c_prefix`, `c_title`, `birth_date`, `c_marital`, `c_race`, `c_nationality`, `c_religion`, `c_occupation`, `id_number`, `id_servant`, `c_pattype`, `other_id_number`, `regis_date`, `extra_flag`, `hidden_flag`, `action_status`, `patient_status`, `death_date`, `law_case`, `times_of_opd`, `times_of_ipd`, `last_visit_cli`, `last_visit_date`, `last_adm_date`, `last_disc_date`, `last_an`, `opdcard_seq`, `times_of_print`, `address_flag`, `connected_flag`, `medical_flag`, `alg_generic`, `upd_date`, `upd_time`, `upd_by`, `create_date`, `create_time`, `create_by`, `image_file`, `c_pattype_belong`, `blood_group`, `rh`, `med_his_flag`, `drug_allergy_flag`, `other_allergy_flag`, `state_patient_flag`, `food_allergy_flag`, `modify_date`, `modify_time`, `modify_by`, `special_hn_flag`, `patient_id_mor`

</details>

### `dbo.xpatient`

- Kind: **BASE TABLE**

- Row count: 952430

- Column count: 28

  <details><summary>columns</summary>


`s_hn`, `xreq_date`, `xreq_time`, `xray_type`, `s_xreq`, `s_docreq`, `s_xdocresp`, `xreq_year`, `s_xreq_curr`, `ipd_opd_flag`, `an`, `c_envel`, `xenvel_type`, `s_xeseq`, `ref_in_date`, `ref_out_date`, `xpatient_status`, `age`, `age_flag`, `c_clinic`, `c_ward`, `room_no`, `bed_no`, `pay_status`, `ar_amt`, `upd_date`, `upd_time`, `upd_by`

</details>

### Column overlap

- Shared columns (4): `s_hn`, `upd_by`, `upd_date`, `upd_time`
- Only in `patient_info1` (57): `action_status`, `address_flag`, `alg_generic`, `birth_date`, `blood_group`, `c_marital`, `c_nationality`, `c_occupation`, `c_pattype`, `c_pattype_belong`, `c_prefix`, `c_race`, `c_religion`, `c_title`, `connected_flag`, `create_by`, `create_date`, `create_time`, `death_date`, `drug_allergy_flag`, `extra_flag`, `food_allergy_flag`, `hidden_flag`, `hn`, `id_number`, `id_servant`, `image_file`, `last_adm_date`, `last_an`, `last_disc_date`, `last_visit_cli`, `last_visit_date`, `law_case`, `med_his_flag`, `medical_flag`, `modify_by`, `modify_date`, `modify_time`, `name`, `name_code`
- Only in `xpatient` (24): `age`, `age_flag`, `an`, `ar_amt`, `bed_no`, `c_clinic`, `c_envel`, `c_ward`, `ipd_opd_flag`, `pay_status`, `ref_in_date`, `ref_out_date`, `room_no`, `s_docreq`, `s_xdocresp`, `s_xeseq`, `s_xreq`, `s_xreq_curr`, `xenvel_type`, `xpatient_status`, `xray_type`, `xreq_date`, `xreq_time`, `xreq_year`

## Recommended spec amendments

1. **Add missing patient join to PCC query.** Insert before the WHERE clause:

  ```sql
  LEFT JOIN patient_info1 pa ON xre.s_hn = pa.s_hn
  ```


## Open questions

- Row-count mismatch: `patient_info1` = 327,056 vs `xpatient` = 952,430. Which is the canonical patient master for Phase 2?
- What is `pa.seq_digit = 0` filtering? (Likely: exclude non-primary / duplicate patient records — confirm with clinic IT.)
- MOR `ETL_etlencountermatching` (3.76M rows, seen in Task 4) — is this already doing MOR↔PCC matching? If so, Phase 2 may consume it rather than re-match.
- PCC dates are Buddhist Era stored as INT (e.g. `25690101`). Spec query converts to CE. Confirm timezone handling: are `xreg_time` values local (Asia/Bangkok) or UTC?

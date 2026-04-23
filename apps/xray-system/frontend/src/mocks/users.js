// Mock users for the CUSDC X-Ray System Phase 1 demo.
//
// Three hardcoded user records, one per spec role (doctor / coordinator /
// finance). Email addresses match the spec's test accounts in
// cusdc-xray-spec-v1.md (Step 10). Names are Thai to verify the IBM Plex
// Sans Thai font stack renders correctly throughout the chrome.
//
// Phase 2 update (2026-04-23, Task 11): doctor_code switched from the
// Phase 1 placeholder 'DR001' to a real clinic doctor code known to have
// data in MOR + PCC. Task 12 or later can replace this with a dropdown
// populated from a /api/doctors endpoint.
//
// Phase 3 will replace this fixture with users loaded from the App
// database via the /api/auth/login endpoint.

export const MOCK_USERS = {
  doctor: {
    email: 'doctor.test@chula.ac.th',
    name: 'ทพ. สมชาย วงศ์วัฒนา',
    role: 'doctor',
    doctor_code: '5376305732',
  },
  coordinator: {
    email: 'coord.test@chula.ac.th',
    name: 'นางสาว ปนัดดา จันทร์เพ็ญ',
    role: 'coordinator',
    doctor_code: null,
  },
  finance: {
    email: 'finance.test@chula.ac.th',
    name: 'นาย ธนากร ศรีสุข',
    role: 'finance',
    doctor_code: null,
  },
}

import "server-only";

// Contas de DESENVOLVIMENTO do painel, uma por restaurante (restauranteN@gmail.com, N = box).
// Só valem fora de produção (ver autenticar.ts). Serão trocadas pelo Supabase Auth (Fase 4).
// Senhas guardadas só como hash scrypt; a senha de teste está em apps/painel/README.md.
export interface ContaDev {
  email: string;
  restauranteId: string;
  senhaHash: string;
}

export const CONTAS_DEV: readonly ContaDev[] = [
  {
    email: "restaurante1@gmail.com",
    restauranteId: "11111111-1111-1111-1111-111111111111",
    senhaHash: "scrypt$X6IOhUV7Ih8xcFj1pw_NRg$gM3vWuKEbeVDmKluCemTq9ABUIlmfxwz2Ru-4NUrnnk",
  },
  {
    email: "restaurante2@gmail.com",
    restauranteId: "22222222-2222-2222-2222-222222222222",
    senhaHash: "scrypt$Nen7Kj_T36Cjg__BeMCyzw$bjGPm0wEvXwHaRJpOp1uDfUJNn6mf5RJpAuoymOOBUs",
  },
  {
    email: "restaurante3@gmail.com",
    restauranteId: "33333333-3333-3333-3333-333333333333",
    senhaHash: "scrypt$74bqKzq33KTbzg4AGcg-5Q$ViAOkXQH8V8EEtrUnQ_Ix_xo92PlaaTKqUFG8ypU-_0",
  },
  {
    email: "restaurante4@gmail.com",
    restauranteId: "44444444-4444-4444-4444-444444444444",
    senhaHash: "scrypt$UeT4P8TKqXu_ZlJo2MzhCw$aG_wERQ3_uIE4CO3GtWTf2Ie50ImX6PoO0H8T6MUh4o",
  },
  {
    email: "restaurante5@gmail.com",
    restauranteId: "55555555-5555-5555-5555-555555555555",
    senhaHash: "scrypt$iDRJMHKzJ2N-k4O-wxwfmQ$g6vxeLPljeHDpQzUSQJbWXn0BK4zkdZrVgWXIxoT_Vw",
  },
  {
    email: "restaurante6@gmail.com",
    restauranteId: "66666666-6666-6666-6666-666666666666",
    senhaHash: "scrypt$WrNF6i1pt0NgkU3ozo5XSw$4G6-jneRfS5Yh6V9Dhmeg0PbkbR7N6UB-6nAy91VwcI",
  },
  {
    email: "restaurante7@gmail.com",
    restauranteId: "77777777-7777-7777-7777-777777777777",
    senhaHash: "scrypt$SIdjDDxFRGlsFouvWuIuWw$fgHt35FKDSYZT6VC8RNkC_xS3vBMVy2MHbb8Hc_ht5Q",
  },
  {
    email: "restaurante8@gmail.com",
    restauranteId: "88888888-8888-8888-8888-888888888888",
    senhaHash: "scrypt$gV7UY5xp22sEtbbTjhYq8w$PZ-S8zLhetisnhL1LRQVynlAozVOHB574Dzv2GFwV1c",
  },
  {
    email: "restaurante9@gmail.com",
    restauranteId: "99999999-9999-9999-9999-999999999999",
    senhaHash: "scrypt$vZ0xUrG0WWtAQOzrJAEGPA$Uaj4rKzdCDSHEtj1HPVdLWkwR_wHgWHvJM0tZL1LuFc",
  },
  {
    email: "restaurante10@gmail.com",
    restauranteId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    senhaHash: "scrypt$arvwRG3DQ-s3adtq-8ChZw$uiKdBI-DLRqtXPUA1ywDWjnGNpPWWW70wmB0i30B3nY",
  },
  {
    email: "restaurante11@gmail.com",
    restauranteId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
    senhaHash: "scrypt$FJUAi9JJgqsQWQBilMV6rQ$KMW4AwbkgUoAGw99Qg0IC-Cb5L3KqoydkBj2tOVGS0Q",
  },
  {
    email: "restaurante12@gmail.com",
    restauranteId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
    senhaHash: "scrypt$kqC1cWDrwKkffIOEVWyf4Q$mpUuZLu6CQrw2Wk4MdMNI9V7Iq1bQKfyW28PbfRhVEI",
  },
];

-- CreateTable
CREATE TABLE "Chamado" (
    "id" SERIAL NOT NULL,
    "laboratorio" TEXT NOT NULL,
    "computador" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Chamado_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Chamado"
  ADD CONSTRAINT "chamado_laboratorio_preenchido"
    CHECK ("laboratorio" ~ '[^[:space:]]'),
  ADD CONSTRAINT "chamado_computador_preenchido"
    CHECK ("computador" ~ '[^[:space:]]'),
  ADD CONSTRAINT "chamado_descricao_preenchida"
    CHECK ("descricao" ~ '[^[:space:]]');
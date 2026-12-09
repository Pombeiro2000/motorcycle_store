-- CreateTable
CREATE TABLE "classification_sessions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "key" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "classification_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classification_observations" (
    "id" SERIAL NOT NULL,
    "session_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "target_id" TEXT NOT NULL,
    "image" TEXT,
    "identified_id" TEXT,
    "correct" BOOLEAN,
    "steps" JSONB,
    "answered_at" TIMESTAMP(3),

    CONSTRAINT "classification_observations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "classification_sessions_user_id_idx" ON "classification_sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "classification_observations_session_id_position_key" ON "classification_observations"("session_id", "position");

-- AddForeignKey
ALTER TABLE "classification_sessions" ADD CONSTRAINT "classification_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classification_observations" ADD CONSTRAINT "classification_observations_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "classification_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TermsAcknowledgement" (
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "version" VARCHAR(32) NOT NULL,
  "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId", "version")
);

CREATE FUNCTION rotasertao_preserve_registration() RETURNS trigger AS $$
BEGIN
  IF NEW."registration" IS DISTINCT FROM OLD."registration" THEN
    RAISE EXCEPTION 'A matrícula da conta é imutável.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "User_preserve_registration"
BEFORE UPDATE OF "registration" ON "User"
FOR EACH ROW EXECUTE FUNCTION rotasertao_preserve_registration();

UPDATE "Route" SET "departureFeeEnabled" = false WHERE "departureFeeEnabled";

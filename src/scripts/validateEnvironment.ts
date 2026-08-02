import "dotenv/config";
import { validateProductionEnvironment } from "@/lib/envSchema";

const result = validateProductionEnvironment(process.env);

if (!result.success) {
  console.error("La configuración de producción es inválida:");
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exitCode = 1;
} else {
  console.log("Configuración de producción válida.");
}

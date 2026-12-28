// Poruka korisniku kad akcija ocjena ili recenzija ne uspije (sučelje je na engleskom)
export function porukaGreske(e: unknown): string {
  switch ((e as { statusCode?: number } | null)?.statusCode) {
    case 401:
      return "Sign in to do this.";
    case 403:
      return "Your account can't do this.";
    case 409: // objaviRecenziju i obrisiRecenziju
      return "This review was reported. You can't edit or delete it until a moderator decides.";
    default:
      return "Something went wrong. Please try again.";
  }
}

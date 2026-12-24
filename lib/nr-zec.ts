/** număr cu zecimale scrise românește: „1,920”, nu „1.920” (care se citește o mie nouă sute douăzeci) */
export const nrZec = (x: number, zecimale: number): string => x.toFixed(zecimale).replace(".", ",");

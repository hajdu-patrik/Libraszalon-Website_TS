import { site } from '@/content/site';

export type PrivacySection = {
  title: string;
  body: string;
};

export const privacy = {
  eyebrow: 'Átlátható adatkezelés, sütik nélkül',
  title: 'Adatkezelési tájékoztató',
  lead:
    'A Libra Masszázs Szalon weboldala tájékoztató jellegű, nem tartalmaz online űrlapot, felhasználói fiókot és nem helyez el reklám- vagy követősütiket.',
  controllerHeading: 'Adatkezelő adatai',
  sectionsHeading: 'Adatkezelési alapelvek és jogok',
  updatedLabel: 'Utolsó frissítés: 2026. december 6.',

  controller: [
    `Adatkezelő neve: ${site.owner} (${site.legalName})`,
    `Székhely és szolgáltatás helye: ${site.address.postalCode} ${site.address.city}, ${site.address.street}.`,
    `E-mail: ${site.email}`,
    `Telefon: ${site.phone}`,
  ],

  sections: [
    {
      title: 'Weboldal használata, sütik és mérések',
      body: 'A libraszalon.hu weboldal megtekintéséhez nincs szükség regisztrációra, és nem alkalmaz hirdetési, remarketing vagy harmadik féltől származó nyomkövető sütiket (cookie-kat). A böngésző munkamenet-tárolójában (sessionStorage) kizárólag két technikai állapot kerül eltárolásra a látogatás idejére: a nyitó animáció lejátszása és az aktuális közlemény bezárása, amelyek a böngészőlap bezárásakor törlődnek. A forgalom és betöltési teljesítmény mérésére süti-mentes, anonim Vercel Analytics és Speed Insights szolgáltatást használunk, amely nem tárol személyes azonosítót a látogató eszközén.',
    },
    {
      title: 'Telefonos és e-mailes kapcsolatfelvétel',
      body: 'Időpontfoglalás és érdeklődés telefonon vagy e-mailben történik. A kapcsolatfelvétel során megadott adatokat (név, telefonszám, e-mail-cím, üzenet tartalma) kizárólag az időpont egyeztetéséhez, a megkeresés megválaszolásához és a szolgáltatás teljesítéséhez kezeljük a GDPR 6. cikk (1) bekezdés b) pontja (szerződés előkészítése és teljesítése) alapján.',
    },
    {
      title: 'Állapotfelmérő lap és hozzájáruló nyilatkozat',
      body: 'Az első masszázs alkalom során szóbeli állapotfelmérés történik, amelynek egészségügyi vonatkozású adatai a biztonságos, egyénre szabott gyógymasszázs elvégzéséhez szükségesek. Ezeket az adatokat kizárólag a vendég kifejezett, írásos hozzájárulásával (GDPR 9. cikk (2) bekezdés a) pontja) rögzítjük a helyszínen aláírt állapotfelmérő lapon és hozzájáruló nyilatkozaton, harmadik fél részére nem adjuk át.',
    },
    {
      title: 'Elektronikus számlázás',
      body: 'Minden igénybe vett szolgáltatásról elektronikus számla készül kizárólag magánszemélyek részére. A számlázáshoz szükséges adatokat (név, lakcím, e-mail-cím) jogi kötelezettség teljesítése (GDPR 6. cikk (1) bekezdés c) pontja, számviteli és adójogi előírások) alapján a jogszabályban előírt 8 évig őrizzük meg.',
    },
    {
      title: 'Technikai szolgáltatók és beágyazott térkép',
      body: 'A weboldal kiszolgálását a Vercel Inc. végzi. A Kapcsolat oldalon megjelenő Google Térkép beágyazás kizárólag akkor töltődik be, amikor a látogató a térkép szakasz közelébe görget; a térkép használatakor a Google adatkezelési szabályzata irányadó. A Facebook-oldalra mutató linkek külső webhelyre vezetnek.',
    },
    {
      title: 'Érintetti jogok és jogorvoslat',
      body: 'A GDPR alapján bármikor kérhetsz tájékoztatást a rólad kezelt személyes adatokról, kérheted azok helyesbítését, törlését vagy az adatkezelés korlátozását, illetve visszavonhatod a hozzájárulásodat a libraszalon@gmail.com e-mail-címen. Panasz esetén a Nemzeti Adatvédelmi és Információszabadság Hatósághoz (NAIH, 1055 Budapest, Falk Miksa utca 9-11., ugyfelszolgalat@naih.hu, naih.hu) fordulhatsz.',
    },
  ] as readonly PrivacySection[],
} as const;

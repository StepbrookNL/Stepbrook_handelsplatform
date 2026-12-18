export const veilingRegels: { nummer: string; tekst: string; onderdelen?: string[] }[] = [
  {
    nummer: "1",
    tekst:
      "Als de veiling is geopend kunnen eigenaren die certificaten willen verkopen tot de einddatum voor registratie van verkooporders aangeven hoeveel certificaten zij willen verkopen. Het maximum is het aantal certificaten dat de eigenaar in bezit heeft. De eigenaar kan een eigen minimumprijs voor de certificaten vragen. Deze kan niet hoger zijn dan de maximumprijs die de veilingbeheerder heeft vastgelegd en ook niet lager dan de minimumprijs die de veilingbeheerder heeft bepaald. De verkoper kan meerdere orders inleggen voor verschillende prijzen, zo lang het totaal aantal aangeboden certificaten niet hoger is dan het aantal dat de verkoper bezit. De verkoper kan ook een bestensorder inleggen. De certificaten worden dan verkocht voor de op de veiling vastgestelde transactieprijs.",
  },
  {
    nummer: "2",
    tekst:
      "Gebruikers die certificaten willen kopen kunnen in een order aangeven hoeveel certificaten zij willen kopen en daarbij een maximumprijs aangeven. De maximumprijs mag niet hoger zijn dan de door de veilingbeheerder vastgestelde maximumprijs en niet lager dan de door de veilingbeheerder ingegeven minimumprijs. Een koper kan meerdere orders inleggen voor verschillende prijzen. Een koper kan ook een bestensorder inleggen. Met een bestensorder geeft de koper aan bereid te zijn de certificaten te kopen tegen de transactieprijs die op de veiling wordt vastgesteld.",
  },
  {
    nummer: "3",
    tekst: "Een gebruiker kan zowel verkoop- als kooporders inleggen.",
  },
  {
    nummer: "4",
    tekst:
      "Als de einddatum voor het registreren van kooporders is verstreken wordt het aanbod en de vraag samengebracht met de doelstelling een evenwichtsprijs te bereiken.",
  },
  {
    nummer: "5",
    tekst: "De veiling wordt direct gesloten als:",
    onderdelen: [
      "er geen vraag is;",
      "er geen aanbod is;",
      "alle biedingen een maximumprijs hebben die lager ligt dan de minimumprijs van het aanbod, tenzij er bestens kooporders zijn ingelegd;",
      "het aanbod een minimumprijs heeft die hoger ligt dan de maximumprijs van de biedingen, tenzij er bestens verkooporders zijn ingelegd.",
    ],
  },
  {
    nummer: "6",
    tekst:
      "In alle andere gevallen worden de transactieprijs en welke certificaathouders hoeveel certificaten kopen en verkopen via het onderstaande proces bepaald:",
    onderdelen: [
      "Het totaal aantal aangeboden certificaten en het totaal aantal gevraagde certificaten wordt berekend.",
      "Zijn er alleen bestens verkooporders dan wordt bekeken bij welke hoogste door kopers aangegeven maximumprijs al het aanbod verkocht kan worden. Deze prijs wordt dan vastgesteld als transactieprijs.",
      "Zijn er alleen bestens kooporders dan wordt bekeken bij welke laagste door verkopers aangegeven minimumprijs al de vraag gevuld kan worden. Deze prijs wordt dan vastgesteld als transactieprijs.",
      "Zijn er alleen bestensorders voor zowel aankoop als verkoop dan wordt de transactieprijs bepaald door de volgende formule: transactieprijs = minimumprijs + (totaal aantal gevraagde certificaten / (totaal aantal gevraagde certificaten + totaal aantal aangeboden certificaten)) * (maximumprijs - minimumprijs).",
      "In alle andere gevallen wordt bepaald wat de hoogste minimumprijs is. Bij die prijs wordt berekend hoeveel certificaten er totaal voor die prijs en met bestensorder gevraagd wordt. Als dit aantal groter is dan of gelijk is aan het aantal aangeboden certificaten bij die prijs dan wordt de hoogste minimumprijs de transactieprijs.",
      "Is dit niet het geval dan blijven de aangeboden certificaten met de hoogste minimumprijs onverkocht in deze veiling en worden punt e opnieuw uitgevoerd. De hoogste minimumprijs in punt e is dan te lezen als de hoogste minimumprijs zonder het eerder verwijderde aanbod.",
      "Het proces van punt f blijft herhaald worden totdat een evenwicht tussen het resterende aanbod en de vraag is bereikt. Kan er geen evenwicht worden bereikt dan wordt de veiling direct gesloten.",
      "Als er een transactieprijs voor de certificaten is bereikt, bepaalt het systeem hoeveel certificaten worden toegewezen aan de kopers en hoeveel certificaten verkopers kunnen verkopen. Bestensorders hebben dezelfde behandeling als orders waarvoor een prijs is opgegeven.",
      "Aan de toewijzing doen alleen mee kopers en verkopers met bestensorders, kopers met biedingen op en boven de transactieprijs en verkopers met biedingen op of onder de transactieprijs. Als hieronder gerefereerd wordt aan kopers of verkopers betreft dit uitsluitend kopers en verkopers die aan punt i voldoen. Met het aanbod en de vraag van deze partijen hieronder worden uitsluitend hun orders die voldoen aan de prijsvoorwaarden van dit punt bedoeld.",
      "Als er even veel certificaten zijn aangeboden als gevraagd krijgen alle kopers het volledig gevraagde aantal certificaten van hun biedingen toegewezen en worden alle door de verkopers aangeboden certificaten verkocht.",
      "Als er meer certificaten gevraagd worden dan aangeboden bepaalt het systeem eerst hoeveel kopers er zijn.",
      "Het aantal voor de transactieprijs te verkopen certificaten wordt gedeeld door het aantal kopers van punt k.",
      "Elke koper krijgt het naar beneden afgeronde aantal certificaten dat in punt l is berekend toegewezen.",
      "Indien een koper voor minder dan het aantal toegewezen certificaten heeft ingeschreven worden de niet door hem afgenomen certificaten en de eventueel nog niet in punt m toegewezen certificaten gelijkmatig verdeeld over de overige kopers zo lang hun gevraagde aantal certificaten nog niet volledig is toegewezen en met dien verstande dat extra certificaten alleen worden toegewezen zo lang alle nog resterende kopers een extra certificaat krijgen.",
      "Als er na de toewijzingen van punt n nog certificaten over zijn, worden deze bij loting toegekend aan de resterende kopers. Een resterende koper kan via loting slechts één certificaat ontvangen. Elke koper die een certificaat bij loting heeft ontvangen wordt uitgesloten van volgende lotingen als er nog certificaten resteren.",
      "Als er meer certificaten worden aangeboden dan gevraagd, zoals kan voorkomen in de situaties van punten b, c en d, bepaalt het systeem eerst hoeveel verkopers er zijn.",
      "Het aantal voor de transactieprijs te kopen certificaten wordt gedeeld door het aantal verkopers.",
      "Elke verkoper mag het naar beneden afgeronde aantal certificaten dat in punt q is berekend verkopen.",
      "Indien verkopers minder dan het in het punt r berekende aantal certificaten hebben aangeboden worden de resterende verkopers in de gelegenheid gesteld deze certificaten en de eventueel nog niet in punt r toegewezen certificaten te verkopen, waarbij de toewijzing gelijkmatig wordt verdeeld over de overige verkopers zo lang hun aangeboden aantal certificaten nog niet volledig is toegewezen en met dien verstande dat extra certificaten alleen worden toegewezen zo lang alle nog resterende verkopers een extra certificaat kunnen verkopen.",
      "Als er na punt s nog certificaten te verkopen zijn, worden deze bij loting verkocht door de resterende verkopers. Een resterende verkoper kan via loting slechts één certificaat verkopen. Elke verkoper die een certificaat via loting heeft verkocht wordt uitgesloten van volgende lotingen als er nog vraag naar certificaten resteert. De veilingbeheerder organiseert de loting.",
    ],
  },
  {
    nummer: "7",
    tekst:
      "De veilingbeheerder ontvangt een overzicht met de transactieprijs en een lijst van verkopers en kopers met daarop het aantal certificaten dat door hen wordt verkocht en gekocht wordt en de door kopers te betalen aankoopbedragen en de door verkopers te ontvangen verkoopbedragen.",
  },
  {
    nummer: "8",
    tekst:
      "De kopers krijgen bericht van de transactieprijs, het aan hen toegewezen aantal certificaten en het te betalen aankoopbedrag. Het aankoopbedrag dient binnen 8 dagen na de datum van het verzenden van het bericht te worden voldaan op de bankrekening die de veilingbeheerder in het bericht heeft aangegeven.",
  },
  {
    nummer: "9",
    tekst:
      "De verkopers krijgen bericht van de transactieprijs, het door hen verkochte aantal certificaten en het te ontvangen verkoopbedrag. In dit bericht is vermeld dat de verkoop onder voorbehoud is van het betalen van aankoopbedragen door alle kopers.",
  },
  {
    nummer: "10",
    tekst:
      "Indien één of meer kopers hun volledige aankoopbedrag niet binnen de opgegeven termijn onder punt 8 hebben voldaan, wordt de veiling opnieuw uitgevoerd volgens de veilingregels en met dien verstande dat de kooporder van de niet (volledig) betalende koper(s) is uitgesloten van de nieuwe veiling. Er bestaat geen mogelijkheid om bij een nieuwe veiling orders aan te passen of nieuwe orders in te leggen.",
  },
  {
    nummer: "11",
    tekst:
      "Indien na uitsluiting van de niet-betalende koper(s) geen vraag of geen match meer overblijft, wordt de veiling gesloten.",
  },
  {
    nummer: "12",
    tekst:
      "Indien bij een nieuwe veiling voor kopers een ander aankoopbedrag tot stand komt, dienen zij het meerdere bij te betalen of krijgen ze het mindere gerestitueerd.",
  },
  {
    nummer: "13",
    tekst:
      "Zijn alle aankoopbedragen voldaan, dan maakt de veilingbeheerder de verkoopbedragen aan de verkopers over.",
  },
  {
    nummer: "14",
    tekst:
      "Als punt 13 is uitgevoerd wordt de veiling afgesloten en worden alle uitgevoerde koop- en verkooptransacties van de veiling in het register van certificaathouders verwerkt.",
  },
];

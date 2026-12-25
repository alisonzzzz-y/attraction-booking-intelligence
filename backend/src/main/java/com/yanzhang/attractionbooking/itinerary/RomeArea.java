package com.yanzhang.attractionbooking.itinerary;

import java.util.Map;

/** Rough neighbourhoods used to group nearby attractions. They are not travel times. */
public enum RomeArea {
    VATICAN("Vatican and Castel Sant'Angelo"),
    ANCIENT_ROME("Ancient Rome"),
    HISTORIC_CENTRE("Historic centre"),
    VILLA_BORGHESE("Villa Borghese"),
    OTHER("Rome");

    private static final Map<String, RomeArea> BY_ATTRACTION = Map.of(
            "vatican-museums-sistine-chapel", VATICAN,
            "st-peters-basilica", VATICAN,
            "castel-sant-angelo", VATICAN,
            "colosseum-archaeological-park", ANCIENT_ROME,
            "domus-aurea", ANCIENT_ROME,
            "capitoline-museums", ANCIENT_ROME,
            "baths-of-caracalla", ANCIENT_ROME,
            "pantheon", HISTORIC_CENTRE,
            "trevi-fountain", HISTORIC_CENTRE,
            "borghese-gallery", VILLA_BORGHESE);

    private final String label;

    RomeArea(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    public static RomeArea of(String attractionId) {
        return BY_ATTRACTION.getOrDefault(attractionId, OTHER);
    }
}

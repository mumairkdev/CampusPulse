"""Ordered issue choices and examples shared by the form and submission validation."""

COMMON = {
    "Electrical": "Flickering lights, broken switches or power outages.",
    "Infrastructure": "Cracked walls, leaking roofs or damaged floors.",
    "Safety & Security": "Blocked exits, exposed wires or other hazards.",
    "Other": "If no category fits, describe the issue and its location below.",
}
TEACHING = {
    "Furniture": "Broken chairs, damaged desks or faulty doors.",
    "Air Conditioning": "The AC leaks, makes noise or fails to cool the room.",
    "Cleaning": "Dirty floors, overflowing bins or spills.",
    **COMMON,
}
LAB = {
    "IT & Computer Labs": "Computers that won’t start, faulty keyboards or software errors.",
    "Networking Equipment": "Disconnected lab computers, damaged network ports or Wi-Fi outages.",
    **TEACHING,
}
AV = {"Audio & Visual Equipment": "Faulty microphones, silent speakers or blank display screens."}
CLASSROOM = {
    "Classroom Equipment": "Damaged whiteboards, broken lecterns or faulty teaching displays.",
    **TEACHING,
}
WASHROOM = {
    "Plumbing": "Blocked toilets, leaking taps, broken flushes or no water.",
    "Cleaning": "Dirty toilets, wet floors, unpleasant smells or overflowing bins.",
    "Washroom Supplies": "Missing soap, empty tissue holders or broken dispensers.",
    "Locks & Privacy": "Broken cubicle locks, damaged partitions or doors that won’t close.",
    "Ventilation": "A broken exhaust fan or poor airflow.",
    **COMMON,
}
PRAYER = {
    "Prayer Facilities": "Missing prayer mats, torn carpets, damaged shoe racks or broken dividers.",
    "Cleaning": "Dusty carpets, stained prayer mats or litter.",
    "Plumbing": "Leaking taps, blocked drains or no water in the ablution area.",
    "Ventilation": "Broken fans or poor airflow in the prayer area.",
    **COMMON,
}

ROOM_CATEGORIES = {
    ("Computer Science", "Multimedia Lab"): {**AV, **LAB},
    ("Computer Science", "General Lab"): LAB,
    ("Computer Science", "Cyber Lab"): {
        **LAB,
        "IT & Computer Labs": "Virtual machines won’t start, lab tools fail or PCs freeze.",
    },
    ("Computer Science", "FYP Lab"): {
        **LAB,
        "IT & Computer Labs": "Faulty workstations, missing development tools or build errors.",
    },
    ("IET", "Networking Lab"): {
        "Networking Equipment": "Faulty routers, switches, patch panels or Ethernet cables.",
        "IT & Computer Labs": "Lab PCs won’t start or network simulators fail to load.",
        **TEACHING,
    },
    ("IET", "Class Room -1"): CLASSROOM,
    ("IET", "Class Room -2"): CLASSROOM,
    ("IET", "IET Hall"): {
        **AV, **TEACHING,
        "Furniture": "Broken audience seats, damaged tables or an unstable podium.",
        "Infrastructure": "Loose stage boards, damaged steps or a leaking ceiling.",
    },
    ("IET", "Nimaz Area"): PRAYER,
    ("IET", "Boys' Washroom"): WASHROOM,
    ("IET", "Girls' Washroom"): WASHROOM,
}

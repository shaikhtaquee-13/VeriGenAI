
import logging
from typing import List, Tuple

import numpy as np
import faiss
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


# ── GLOBAL MODEL CACHE ──────────────────────────────────────────────────────

_model = None


def get_model():
    """Load the embedding model once to avoid repeated loading."""
    global _model

    if _model is None:
        logger.info(
            "Loading sentence-transformer model (all-MiniLM-L6-v2)..."
        )
        _model = SentenceTransformer("all-MiniLM-L6-v2")

    return _model


# ── RAG SYSTEM ──────────────────────────────────────────────────────────────

class RAGSystem:
    """Retrieval-Augmented Generation system using FAISS and Sentence Transformers."""

    def __init__(self):
        self.model = None
        self.index = None
        self.documents = []
        self._initialized = False

    def initialize(self):
        """Initialize the embedding model and FAISS index."""
        try:
            self.model = get_model()
            self.load_documents()
            self.create_embeddings()

            self._initialized = True
            logger.info("RAG system initialized successfully")

        except Exception:
            logger.exception("Error initializing RAG system")
            raise RuntimeError("RAG initialization failed")

    # ── DOCUMENTS ──────────────────────────────────────────────────────────

    def load_documents(self):
        """Load knowledge base documents with metadata."""

        self.documents = [

            # ── SCIENCE & NATURE ────────────────────────────────────────────

            {
                "title": "Photosynthesis Basics",
                "content": "Photosynthesis is the process by which plants convert light energy into chemical energy stored as glucose."
            },
            {
                "title": "Photosynthesis Location",
                "content": "Photosynthesis occurs in chloroplasts in plant leaves using sunlight, water, and carbon dioxide."
            },
            {
                "title": "Water Cycle",
                "content": "The water cycle includes evaporation, condensation, precipitation, and collection in bodies of water."
            },
            {
                "title": "Climate Change",
                "content": "Climate change refers to long-term changes in global temperature patterns caused by human activities such as burning fossil fuels."
            },
            {
                "title": "DNA",
                "content": "DNA (deoxyribonucleic acid) carries the genetic instructions for the development and functioning of all living organisms."
            },
            {
                "title": "Gravity",
                "content": "Gravity is a fundamental force that attracts objects with mass toward each other. Earth's gravity gives weight to objects."
            },
            {
                "title": "Speed of Light",
                "content": "The speed of light in a vacuum is approximately 299,792 kilometers per second (186,282 miles per second)."
            },
            {
                "title": "Human Body",
                "content": "The human body has 206 bones, about 600 muscles, and approximately 37 trillion cells."
            },
            {
                "title": "Solar System",
                "content": "The solar system consists of the Sun and eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune."
            },
            {
                "title": "Black Holes",
                "content": "A black hole is a region of spacetime where gravity is so strong that nothing, not even light, can escape from it."
            },
            {
                "title": "Evolution",
                "content": "Evolution is the process of change in species over generations through natural selection, first described by Charles Darwin."
            },
            {
                "title": "Atoms",
                "content": "Atoms are the basic building blocks of matter, consisting of protons, neutrons in the nucleus and electrons orbiting around it."
            },

            # ── AI & TECHNOLOGY ─────────────────────────────────────────────

            {
                "title": "AI Overview",
                "content": "Artificial intelligence is a field of computer science that enables machines to perform tasks requiring human intelligence."
            },
            {
                "title": "Machine Learning",
                "content": "Machine learning allows systems to learn patterns from data without explicit programming."
            },
            {
                "title": "Deep Learning",
                "content": "Deep learning uses neural networks with multiple layers to learn representations of data for complex tasks like image recognition."
            },
            {
                "title": "Large Language Models",
                "content": "Large language models (LLMs) like GPT and Claude are AI systems trained on vast amounts of text to understand and generate human language."
            },
            {
                "title": "Internet",
                "content": "The Internet is a global network of computers that communicate using standardized protocols, enabling the World Wide Web, email, and other services."
            },
            {
                "title": "Blockchain",
                "content": "Blockchain is a distributed ledger technology that records transactions across many computers in a secure and transparent way."
            },

            # ── WORLD HISTORY ───────────────────────────────────────────────

            {
                "title": "India Independence",
                "content": "India gained independence from British rule on August 15, 1947, after nearly 200 years of colonial rule. The independence movement was led by Mahatma Gandhi and Jawaharlal Nehru."
            },
            {
                "title": "World War II",
                "content": "World War II lasted from 1939 to 1945 and involved most of the world's nations. It ended with the defeat of Nazi Germany and Imperial Japan."
            },
            {
                "title": "World War I",
                "content": "World War I lasted from 1914 to 1918. It was triggered by the assassination of Archduke Franz Ferdinand and resulted in over 20 million deaths."
            },
            {
                "title": "French Revolution",
                "content": "The French Revolution began in 1789 and led to the abolition of the French monarchy, the establishment of a republic, and major social and political change in France."
            },
            {
                "title": "American Independence",
                "content": "The United States declared independence from Britain on July 4, 1776. The Declaration of Independence was primarily written by Thomas Jefferson."
            },
            {
                "title": "Cold War",
                "content": "The Cold War was a period of geopolitical tension between the United States and Soviet Union from 1947 to 1991, characterized by nuclear arms race and proxy wars."
            },
            {
                "title": "Moon Landing",
                "content": "On July 20, 1969, NASA astronaut Neil Armstrong became the first human to walk on the Moon during the Apollo 11 mission."
            },
            {
                "title": "Fall of Berlin Wall",
                "content": "The Berlin Wall, which divided East and West Germany, fell on November 9, 1989, marking the end of the Cold War era in Europe."
            },
            {
                "title": "Renaissance",
                "content": "The Renaissance was a cultural and intellectual movement in Europe from the 14th to 17th centuries, marked by renewed interest in classical art, science, and philosophy."
            },
            {
                "title": "Industrial Revolution",
                "content": "The Industrial Revolution began in Britain in the late 18th century and transformed manufacturing, agriculture, and society through mechanization and steam power."
            },
            {
                "title": "Ancient Egypt",
                "content": "Ancient Egypt was one of the earliest civilizations, known for the pyramids, pharaohs, and the Nile River which enabled agriculture in the desert."
            },
            {
                "title": "Roman Empire",
                "content": "The Roman Empire was one of the largest empires in ancient history, lasting from 27 BC to 476 AD and spreading Roman law, language, and culture across Europe."
            },

            # ── GEOGRAPHY ───────────────────────────────────────────────────

            {
                "title": "Earth Facts",
                "content": "Earth is the third planet from the Sun, the only known planet with life, and has one natural satellite called the Moon."
            },
            {
                "title": "Largest Countries",
                "content": "The largest countries by area are Russia, Canada, United States, China, and Brazil. Russia is by far the largest at over 17 million square kilometers."
            },
            {
                "title": "Highest Mountain",
                "content": "Mount Everest, located in the Himalayas on the border of Nepal and Tibet, is the highest mountain on Earth at 8,848.86 meters above sea level."
            },
            {
                "title": "Longest River",
                "content": "The Nile River in Africa is traditionally considered the longest river in the world at approximately 6,650 kilometers, though some studies suggest the Amazon may be longer."
            },
            {
                "title": "World Oceans",
                "content": "Earth has five oceans: the Pacific (largest), Atlantic, Indian, Southern, and Arctic. The Pacific Ocean covers more area than all land masses combined."
            },
            {
                "title": "Amazon Rainforest",
                "content": "The Amazon Rainforest in South America is the world's largest tropical rainforest, covering over 5.5 million square kilometers and home to 10% of all species on Earth."
            },
            {
                "title": "Continents",
                "content": "Earth has seven continents: Africa, Antarctica, Asia, Australia (Oceania), Europe, North America, and South America. Asia is the largest by both area and population."
            },

            # ── FAMOUS PEOPLE ───────────────────────────────────────────────

            {
                "title": "Albert Einstein",
                "content": "Albert Einstein was a German-born physicist who developed the theory of relativity and won the Nobel Prize in Physics in 1921 for his discovery of the photoelectric effect."
            },
            {
                "title": "Isaac Newton",
                "content": "Isaac Newton was an English mathematician and physicist who formulated the laws of motion and universal gravitation in the 17th century."
            },
            {
                "title": "Mahatma Gandhi",
                "content": "Mahatma Gandhi was an Indian independence activist who led India's nonviolent resistance movement against British colonial rule through civil disobedience."
            },
            {
                "title": "Nelson Mandela",
                "content": "Nelson Mandela was a South African anti-apartheid activist who became South Africa's first Black president in 1994 after serving 27 years in prison."
            },
            {
                "title": "Marie Curie",
                "content": "Marie Curie was a Polish-French physicist and chemist who was the first woman to win a Nobel Prize and the only person to win Nobel Prizes in two different sciences (Physics and Chemistry)."
            },
            {
                "title": "Shakespeare",
                "content": "William Shakespeare was an English playwright and poet from the 16th century, widely regarded as the greatest writer in the English language. He wrote 37 plays and 154 sonnets."
            },

            # ── ECONOMICS & POLITICS ────────────────────────────────────────

            {
                "title": "United Nations",
                "content": "The United Nations (UN) was founded in 1945 after World War II with 51 member states. Today it has 193 member states and works to maintain international peace."
            },
            {
                "title": "GDP",
                "content": "Gross Domestic Product (GDP) is the total monetary value of all goods and services produced in a country in a given period, used to measure economic output."
            },
            {
                "title": "Inflation",
                "content": "Inflation is the rate at which the general level of prices for goods and services rises, reducing purchasing power of money over time."
            },
            {
                "title": "Democracy",
                "content": "Democracy is a system of government where citizens exercise power by voting. It can be direct (citizens vote on laws) or representative (citizens elect officials)."
            },

            # ── HEALTH & MEDICINE ───────────────────────────────────────────

            {
                "title": "Vaccines",
                "content": "Vaccines stimulate the immune system to produce antibodies against specific diseases, providing protection without causing the disease itself."
            },
            {
                "title": "COVID-19",
                "content": "COVID-19 is an infectious disease caused by the SARS-CoV-2 virus, first identified in Wuhan, China in 2019. It became a global pandemic in 2020."
            },
            {
                "title": "Heart",
                "content": "The human heart beats approximately 100,000 times per day, pumping about 2,000 gallons of blood through the body's circulatory system."
            },
            {
                "title": "Brain",
                "content": "The human brain contains approximately 86 billion neurons and consumes about 20% of the body's total energy despite being only 2% of body weight."
            },

            # ── ARTS & CULTURE ──────────────────────────────────────────────

            {
                "title": "Olympics",
                "content": "The Olympic Games are an international sports competition held every four years. The Summer and Winter Olympics alternate every two years."
            },
            {
                "title": "World Cup",
                "content": "The FIFA World Cup is the world's most prestigious international football (soccer) tournament, held every four years with 32 national teams competing."
            },
        ]

        logger.info("Loaded %d documents", len(self.documents))

    # ── EMBEDDINGS ─────────────────────────────────────────────────────────

    def create_embeddings(self):
        """Create a FAISS index from document embeddings."""

        if not self.documents or self.model is None:
            raise ValueError(
                "Documents and model must be initialized first"
            )

        try:
            texts = [doc["content"] for doc in self.documents]

            embeddings = self.model.encode(texts)
            embeddings = np.array(embeddings).astype("float32")

            # Normalize embeddings for cosine similarity.
            faiss.normalize_L2(embeddings)

            dimension = embeddings.shape[1]

            # IndexFlatL2 returns squared L2 distances.
            self.index = faiss.IndexFlatL2(dimension)
            self.index.add(embeddings)

            logger.info(
                "FAISS index created with %d documents",
                len(self.documents)
            )

        except Exception:
            logger.exception("Error creating embeddings")
            raise RuntimeError("Embedding creation failed")

    # ── SEARCH ──────────────────────────────────────────────────────────────

    def search_similar_docs(
        self,
        query: str,
        top_k: int = 3
    ) -> List[Tuple[str, float]]:
        """
        Search for documents similar to the query.

        Returns:
            List of tuples containing (document content, similarity score).
        """

        if not self._initialized:
            logger.warning(
                "RAG system not initialized, initializing..."
            )
            self.initialize()

        try:
            if not query or not query.strip():
                return []

            if not self.documents or self.index is None:
                return []

            k = max(1, min(top_k, len(self.documents)))

            # Generate query embedding.
            query_embedding = self.model.encode([query])
            query_embedding = np.array(
                query_embedding
            ).astype("float32")

            # Normalize query embedding.
            faiss.normalize_L2(query_embedding)

            # Search the FAISS index.
            distances, indices = self.index.search(
                query_embedding,
                k
            )

            results = []

            for i, idx in enumerate(indices[0]):

                # Skip invalid indices.
                if idx < 0:
                    continue

                # FAISS IndexFlatL2 returns squared L2 distance.
                # For normalized vectors:
                # Cosine similarity = 1 - (squared L2 distance / 2).
                squared_l2_distance = float(distances[0][i])

                similarity = 1.0 - (
                    squared_l2_distance / 2.0
                )

                # Preserve the existing 0–1 score interface.
                similarity = max(
                    0.0,
                    min(1.0, similarity)
                )

                doc = self.documents[int(idx)]

                results.append(
                    (doc["content"], similarity)
                )

            logger.info(
                "RAG returned %d documents with similarity scores: %s",
                len(results),
                [round(score, 4) for _, score in results]
            )

            return results

        except Exception:
            logger.exception("Error searching documents")
            raise RuntimeError("RAG search failed")

    # ── CONTEXT ─────────────────────────────────────────────────────────────

    def get_context(
        self,
        query: str,
        top_k: int = 3
    ) -> str:
        """Return combined context for the LLM."""

        results = self.search_similar_docs(query, top_k)

        context = "\n".join(
            [f"- {content}" for content, _ in results]
        )

        return context

    # ── STATUS ──────────────────────────────────────────────────────────────

    def is_initialized(self) -> bool:
        """Check whether the RAG system has been initialized."""
        return self._initialized


# ── GLOBAL INSTANCE ─────────────────────────────────────────────────────────

_rag_system = None


def get_rag_system() -> RAGSystem:
    """Return the shared RAG system instance."""

    global _rag_system

    if _rag_system is None:
        _rag_system = RAGSystem()

    return _rag_system

import json
import time
from ddgs import DDGS

path = r"C:\Users\Boudy\Desktop\CR7\dist\images-metadata.json"

with open(path, encoding="utf-8") as f:
    data = json.load(f)

with DDGS(timeout=30) as ddgs:

    for i, item in enumerate(data[:5]):

        query = item["query"]

        print(f"[{i+1}] {query}")

        try:
            results = list(ddgs.images(query, max_results=1))

            if results:
                item["image"] = results[0]["image"]
                item["source"] = results[0]["url"]
                item["status"] = "success"
                print("SUCCESS")
            else:
                item["status"] = "missing"
                print("NO RESULTS")

        except Exception as e:
            item["status"] = "error"
            print("ERROR:", e)

        time.sleep(2)

with open(path, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
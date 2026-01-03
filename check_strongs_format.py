
import json

def check():
    with open('bibles/kjv_strongs_morph.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    for item in data:
        text = item['text']
        if "strong:G" in text:
            # print(f"Found Greek: {text[:100]}")
            pass
            # Find a single digit G if possible?
            # finding G1
            if "strong:G1\"" in text or "strong:G1 " in text: 
                 print(f"Found G1: {text.encode('utf-8')}")
                 return
            if "strong:G1234" in text: # check standard 4 digit
                 print(f"Found G1234: {text.encode('utf-8')}")
                 return
            if "strong:G0001" in text:
                 print(f"Found G0001: {text.encode('utf-8')}")
                 return
                 
    # Just print the first one found
    for item in data:
        if "strong:G" in text:
             print(f"First Greek: {item['text'][:100]}")
             break

if __name__ == "__main__":
    check()

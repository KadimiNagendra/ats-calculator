import urllib.request
import json

def test_profile_lifecycle():
    get_url = "http://localhost:8000/api/v1/profile"
    post_url = "http://localhost:8000/api/v1/profile"
    
    # 1. Fetch initial profile
    try:
        response = urllib.request.urlopen(get_url)
        initial_profile = json.loads(response.read().decode('utf-8'))
        print("Initial Profile fetched from DB:")
        print(json.dumps(initial_profile, indent=2))
    except Exception as e:
        print("Failed to fetch initial profile:", e)
        return
        
    # 2. Save new profile details
    test_profile_data = {
        "name": "Jane Doe",
        "contact": {
            "name": "Jane Doe",
            "email": "jane.doe@example.com",
            "phone": "123-456-7890",
            "linkedin": "linkedin.com/in/janedoe",
            "github": "github.com/janedoe",
            "website": "janedoe.com",
            "location": "Oakland, CA"
        },
        "summary": "Expert Software Engineer specializing in frontend development.",
        "skills": ["React", "TypeScript", "Tailwind CSS"],
        "experience": [
            {
                "company": "Tech Corp",
                "position": "Frontend Lead",
                "location": "San Francisco, CA",
                "duration": "2022 - Present",
                "highlights": ["Built dynamic user interfaces using React and state managers."]
            }
        ],
        "education": [
            {
                "degree": "B.S. in Computer Science",
                "institution": "UC Berkeley",
                "location": "Berkeley, CA",
                "duration": "2018 - 2022"
            }
        ],
        "projects": [
            {
                "name": "Portfolio Website",
                "tech": "React, Vite",
                "description": "Designed a modern portfolio site with smooth scroll and animations."
            }
        ]
    }
    
    payload = {
        "profile_data": test_profile_data
    }
    
    headers = {"Content-Type": "application/json"}
    req = urllib.request.Request(post_url, data=json.dumps(payload).encode('utf-8'), headers=headers)
    
    try:
        response = urllib.request.urlopen(req)
        saved_result = json.loads(response.read().decode('utf-8'))
        print("\nSaved Profile response from DB:")
        print(json.dumps(saved_result, indent=2))
    except Exception as e:
        print("Failed to save profile:", e)
        return

    # 3. Re-fetch profile to verify persistence
    try:
        response = urllib.request.urlopen(get_url)
        verified_profile = json.loads(response.read().decode('utf-8'))
        print("\nVerified Profile fetched after save:")
        print(f"Name matched: {verified_profile['profile_data']['name'] == 'Jane Doe'}")
        print(f"Skills count: {len(verified_profile['profile_data']['skills'])}")
        print(f"Experience parsed count: {len(verified_profile['profile_data']['experience'])}")
    except Exception as e:
        print("Failed to verify profile persistence:", e)

if __name__ == "__main__":
    test_profile_lifecycle()
